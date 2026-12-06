# Gravecaller · development plan

Written 2026-11-28. This is the plan to take the first playable slice to a game with fluid combat, a
full skill system and ten boss fights. It is a design and a build order; nothing in it is built yet.

It is written so that someone with none of the conversation behind it can build from it.

## The files

| File | What it holds |
|---|---|
| `00-README.md` | This file: what the game is, the rules that apply everywhere, where the ideas came from, open decisions |
| `01-feel-and-animation.md` | Why the slice feels stiff and the full fix: rigs, animation, hit weight, look, camera, sound |
| `02-combat-and-skills.md` | Controls, moving while attacking, weapons, counters, gauges, skills, shadows, the System layer, the talent tree |
| `03-bosses.md` | The boss framework and the ten bosses |
| `04-build-order.md` | Pace rules, technical groundwork, sixteen milestones, the "later" list |
| `05-progression-gear-jobs.md` | Slower levels, an Ashfang buff and Arise as a chance (**built in v0.15.0**). Gear and crafting (**built in v0.19.0**). Job quests (**a proposal, not approved or built**) |
| `06-dungeons.md` | Gates as three random floors to explore: anchors to break, and a portal to find on each floor. Approved; **step 1, one kennel floor, built in v0.21.0** |
| `07-hunter-look-and-jobs.md` | The hunter's new base look and the two jobs, Mourncaller (robes, scythe) and Gloamblade (slim armour, sword). **A plan, not built** |
| `08-arise.md` | A unique Arise scene for each boss. **Built in v0.25.0** |
| `09-home-runs-red-gates.md` | The next eight builds (2026-12-03): run rewards (memories, the Undertaker), Red Gates, the Roll, a walkable home with people, the training yard, one shadow of each type with Dispatch, and a full options menu with rebinding. **Builds 1–6 are live (v0.28.0 to v0.33.0, last pushed 2026-12-04 as 88d393d); builds 7 and 8 are a plan** |
| `SPOILERS-red-gates.md` | What each boss adds in its harder version. For the builder; the player may prefer not to read it |
| `14-hale-hollow-and-colossus.md` | The last two C-rank bosses designed in full: looks, every move, rooms, gates, sound, music, rewards. A proposal (2026-12-05) |
| `SPOILERS-hale-hollow-colossus.md` | Their entrances, phase-change scenes, last acts, endings, Arise scenes and Red versions. For the builder |

Read in that order. Start building at `04-build-order.md`, milestone 1.

**Shared references** in `C:\Users\Cedef\OneDrive\Documents\sprite-library`:
- `DESIGN-PHILOSOPHY.md`: why the game looks this way.
- `GUIDE.md`: the rules for sprites, motion, bosses and effects.
- `vfx/`: picture sheets of every effect and every boss move, with recipes and palettes. The sheets are made
  by `tools/vfx-sheets/`.

---

## 1. What the game is

A single-player action RPG played in the browser. The player is the weakest ranked hunter until a
System begins granting levels, quests and one power no one else has: raising what they kill as shadows
that fight for them.

It is an original game in the genre of Solo Leveling and Sword Art Online. It borrows the genre's
structures (ranks, gates, a System, an army of the defeated, floor bosses) and none of their
characters, names, story or art.

### Pillars

1. **Combat that feels good in the hands.** Vindictus-style light chains into smash finishers, with
   skills in support. Fast, readable, never stiff, never stuck.
2. **A kit that grows one idea at a time**, so it ends up deep without ever arriving all at once.
3. **Arise.** Every boss becomes a soldier, a skill and a talent socket. How well it was beaten decides
   how good the soldier is, which is the reason to fight it again.
4. **Bosses as events.** Each one has its own idea, its own moves, its own place and moments worth
   talking about afterwards.
5. **Satisfying to grind.** Short gates, visible growth, and refights that are about playing better,
   not waiting for a drop.

### Where it stands today

- **v0.21.0 "The Lower Kennels":** the first **dungeon floor** (step 1 of `06-dungeons.md`). The Ashen Kennel's road of rooms becomes
  one random floor to explore: nine rooms joined by passages, packs that wake when he comes in, rooms that shut behind walls of light
  until everything in them is dead (the user asked for this), three anchors of which he must break two, a thread of light toward the portal,
  a small map, doorway signs (an idea from Sephiria, which the user asked for), and the fire, where he rises if he dies. The portal goes to Ashfang.
  It pays what the old road did. `?road` brings back the old road. **Pushed on 2026-12-02. Not yet played by the user.**
- **v0.20.0 "The Unswept Garden":** **Chiyo**, the first C-rank boss, from the user's idea of a young swordswoman in a pale pink
  kimono, with cherry blossoms and a katana kept in her sleeve. They gave feedback on her sprite three times, then saw all
  her moves before saying "looks good let's build". The same version makes every gate boss harder, with bigger attacks and
  warnings, and gives Ashfang, the Bell Warden, Matron Silk and Vael two new moves each (the user asked for both). Part hits shake
  instead of flashing, and the controls window folds away. See "As built (v0.20.0)" in `04-build-order.md`. Jobs move back one
  version. **Pushed on 2026-12-02. Not yet played by the user.**
- **v0.19.0 "Salt and Iron":** gear and crafting together. The user chose this after saying "continue building systems".
  Rooms give salt, bosses give a keepsake and any parts broken in that fight, and all ten items are made in the hub's new
  **Forge**. Nothing is luck. The weapons and armour change how he looks. See section 5 of `05-progression-gear-jobs.md`, and
  "As built (v0.19.0)" in `04-build-order.md`. **Pushed on 2026-12-02 at the user's request, but not yet played by them.**
- **v0.18.0 "The Last Field":** **Eschar, the Burnt**, the C-rank promotion boss, from the user's handwritten notes. It's a
  demon with a crystal sword and a silver one, and it grows wings. The user saw its look, its transformation and all its moves
  before saying "build it". See "As built (v0.18.0)" in `04-build-order.md`. Gear and jobs move back one version. **Pushed on 2026-12-01 at the user's request, but not yet
  played by the user.**
- **v0.17.0 "The Long Stair":** **Thole, the Unyielding**, the final D-rank boss, with his gate, three new
  enemies and rewards. The user approved his plan and asked for all of it in one build. During the build they
  also asked for bosses to aim at shadows about 10% of the time (area attacks still hit them), and for shadow
  damage numbers. Later that day they asked for longer staggers, tougher parts that need aiming (and points
  that break them faster), a Throne tab for each tree, and clearer names for light and heavy attacks. See "As built (v0.17.0)" in `04-build-order.md`. **Pushed on 2026-12-01 at the user's request, but not yet
  played by the user.**
- **v0.16.0 "Grave Tide":** built from two messages. In the first, the user said the bosses should be "a bit
  stronger or do a bit more" and that Vael is "pretty easy". They also asked for the mixed squads back and
  said "content still feels small". The second asked for PoE- or Diablo-like mobs of small enemies that
  rarely leave a flame, flames that last longer, and a skill that raises every small enemy nearby for 10 s.
  The build adds tougher bosses, **mixed squads led by one shadow that costs 1**, **Matron Silk and the Silk
  Hollow**, **hordes**, and **Gravecall**. See "As built (v0.16.0)" in `04-build-order.md`. **Pushed on 2026-12-01, and
  not yet played by the user.**
- **v0.15.3 "New Tricks":** the user called the fights "really cool so far" and asked for a few more moves.
  Ashfang, the Bell Warden and Vael have three new ones each. Once an act's list runs out, bosses now mix
  all of it instead of repeating its last few sets. See "As built (v0.15.3)" in `04-build-order.md`. Not
  yet played by the user.
- **v0.15.2 "Forked Road":** the user said the game is "sick", but the early stages are "just stage stage
  boss". They asked for more kinds of enemies, and for a choice between one big summon with a bonus for
  the player and a few small ones. Rooms now have goals and a choice of doors, seven more monsters are on
  the road, and shadows fought as **one champion with a bond, or a pack** (v0.16.0 replaced that rule). See "As built (v0.15.2)" in
  `04-build-order.md` and section 8 of `02-combat-and-skills.md`. Not yet played by the user.
- **v0.15.1 "Broken Kennels":** the user asked for varied layouts and a few more rooms in the E gate. It
  now has four fight rooms before Ashfang, picked from eight layouts. See "As built (v0.15.1)" in
  `04-build-order.md`. Not yet played by the user.
- **v0.15.0 "Grudge":** the first build of `05-progression-gear-jobs.md`: slower levels, a tougher
  Ashfang, and Arise as a chance. The user approved it. Gear was built later (v0.19.0). Jobs (now v0.21.0 to v0.23.0) are
  still proposals. Not yet played by the user.
- **v0.14.0 "The Drowned Chapel":** milestone 6 is built: the Bell Warden and his gate, flooded rooms,
  the Toller, hunter ranks and the D-rank exam. What differs from the design is under "As built
  (v0.14.0)" in `03-bosses.md` and `04-build-order.md`. Not yet played by the user. They were at work
  and asked for more ("keep polishing and building"), so it was built before they had played v0.13.0.
  **The checkpoint after milestone 5 still hasn't happened:** don't start milestone 7 until they have
  played, or say to carry on.
- **v0.13.0 "The Throne":** milestone 5 is built: the talent screen, the Blade and Phantom branches and
  two shadow sockets. What differs from the design is under "As built (v0.13.0)" in `04-build-order.md`.
  Part one is finished.
- **v0.12.0 "The Oathless":** milestones 1 to 4 are built, along with the pixel-art rework, nine Bestiary
  monsters and a second gate with its boss, Vael. Not yet played by the user: milestone 4 and everything
  new since v0.10.0. The rest of this list describes the first version, which the plan was written from.

- Live at `https://ceddikers.github.io/gravecaller/` (repository `ceddikers/gravecaller`, branch `main`).
- Seven plain script files, about 2,500 lines: one gate of three rooms, the boss Ashfang, Arise,
  deployable shadows with Command points, a stat screen, synthesised sound.
- The user's verdict on it: "a cool start; lots of animations feel stiff"; sprites could look much
  cooler; attacking roots the player, which feels stuck.

---

## 2. Rules that apply to everything

Most of these were set by the user on earlier projects (Chalice, Emberfall, The Seven Flames, Hero
Siege) and are carried over here on the assumption they still hold. See "Open decisions" below.

**Combat and feel**
- The player can always move. Attacks slow movement; only the strike of a smash plants the feet.
- Nothing snaps between poses. Every attack is gather, strike, settle.
- Each attack, each enemy and each boss move has its own silhouette and its own sound.
- Numbers stay small. A 1,000 crit is a rare, exciting number.

**Bosses**
- Telegraphs are never hidden, on any difficulty. Red is damage. A blue flash on the body can be
  countered. Safe spots are never painted.
- No on-screen words telling the player what a mechanic is or what to do.
- No logic puzzles; action, reading, positioning and nerve.
- Fixed choreography that reacts to where the player is. Learnable, not random.
- In a chain, show the next strike clearly and the one after faintly.
- Overlapping moves is a highlight, not the default. Leave real time to hit the boss.
- A stagger check is always something the player wants to stop.
- Big moments take two to four seconds and are staged. At least one per boss is caused by the player.
- No two bosses share a signature. The finale of a rank is its hardest fight.
- Harder versions add moves. They never hide tells or only raise numbers.
- Skill is tested, not stats: no timer that only gear can beat.

**Skills and talents**
- A talent gives a new ability or changes how something behaves. Plain percentage nodes are rare.
- The class gauge has its own shape, built up and spent, always visible.
- Tooltips are in-game and give exact numbers with the formula.
- Summons never scale from the owner's stats; they have their own levels and a hard cap on how many.

**Look**
- Characters have weight and volume, never stick-thin.
- Get reference art before designing how any effect looks.
- Flat, hard-edged effect shapes with glow only at the core. Shadow power is black flame, not soft glow.
- Menus are refined: hairline frames, one accent, no stacked glows.

**Working**
- Small playable slices. One milestone, one build, then the user plays it.
- Short playtest checklists. New ideas go on the "later" list.
- Every new boss or area is planned with its sound effects, music and arena from the start (rule 17 in `03-bosses.md`).
- Do not spoil staged moments or Red Gate moves before the user has played them.
- Never push to the live site without being told to.

---

## 3. Where the ideas came from

### Our own earlier research (read for this plan)

| Source | What was taken |
|---|---|
| MMO raid mechanics library (26 archetypes from Lost Ark, FFXIV, WoW, GW2, Destiny) | The mechanic types behind each boss: timed stagger checks, counters, part breaks that expose weak points, tethers, carried hazards, hide-behind, shrinking arenas, replayed echoes, movement-state rules, the inside-the-boss space, kill-order pairs, the stop-attacking window |
| MMO boss attack pattern catalogue (about 190 moves) | Move grammar: tell, shape, answer, twist. Specific patterns reworked: inside-or-outside read from a weapon (Bell Warden's chain), which-shoulder half-room cleaves (Hale), a planted limb becoming a weak point (Colossus's hand), repeat-on-hit, lean shows sweep direction (Bellows), front grab into follow-up |
| Emberfall design document, "Finding a fight's idea" | The eleven questions each boss answers, adapted for one player |
| Emberfall fight research and playthrough review | Acts gated by health with content by time; closing loops instead of hard enrage; warning lengths; "introduce alone, then combine"; what made fights feel bad (two lethal checks close together, clutter, checks that snowball) |
| Emberfall staging notes | Build-up, one held beat, release; moments caused by the player; a dimmed room keeps telegraphs bright; the warning, impact, aftermath brief for every move |
| Chalice code (the user's own Vindictus-style game) | The 2.5D projection; the channel-based rig with IK legs and planted feet; chase smoothing constants; polar smoothing of the weapon tip; cape chains and springs; the smear, impact star and outline techniques; hit-stop and shake values; the counter, parry and clash timings; the per-boss hook checklist |
| Hero Siege guide | Summons must not scale from the owner; cap percent-of-health damage; test stacking passives at three levels; leash and reset rules |
| Feedback notes across projects | Every rule in section 2 |

Lost Ark specifically shaped: the three boss gauges (health, stagger, parts), blue-flash counters,
back and head attack bonuses, and grabs that allies break.
Vindictus shaped: the light-chain-into-smash system itself, part breaks that drop materials, clashes.

### Solo Leveling and its game (researched for this plan)

What the series' system does well, and how this plan uses it:

| From the source | Why it works | Here |
|---|---|---|
| One rank ladder for hunters and gates | Any mismatch is readable at once | E to S ranks for both |
| Red gates seal behind you | Removes retreat | Red Gates are the hard versions |
| The nemesis becomes your unit, on one word | The best beat in the genre | Arise on every boss, staged every time |
| Shadows have grades and grow | Old favourites stay useful | Five grades from Dominance, plus levels |
| Destroyed shadows re-form from mana | The army is a budget, not a consumable | Re-forming on a timer, or at once for mana |
| Exchange and Domain | Position and burst | Shadow Exchange talent; Monarch's Domain ultimate |
| One new verb per story arc | Complexity arrives in steps | One new idea per rank |
| Job-change trial | A skill test that changes the build | The D-rank job trial |
| Returning to a former terror and trivialising it | Felt growth | Refighting early bosses with a squad |

Where this plan deliberately differs:

- **Extraction is earned, not rolled.** The source gives three attempts with odds. Here the grade comes
  from how well the fight was played, so refighting is about skill.
- **Daily quests carry no punishment.** The penalty zone becomes an optional challenge opened by a key.
- **Shadows are a standing squad**, not the timed one-at-a-time assists of the official game.

What reviewers disliked in the official game, and the answer here:

| Complaint | Answer |
|---|---|
| Timers and health thresholds that gate on stats regardless of skill | No stat-gated timers; a slow kill only scores lower |
| Fights that unfold the same way; early button-mashing | Acts in fixed order but targets react; finishers, counters and position matter from boss one |
| Camera and targeting trouble; allies missing | Fixed 2.5D camera, mouse aim; shadows have simple, reliable behaviours and roles |
| Chores, time gates, gacha | None |

Other games' summon budgets were compared; Path of Exile 2's reserved pool is the closest relative of
Command points. Since v0.16.0, one shadow leads and costs 1, and the rest cost their full price.

---

## 4. Open decisions for the user

None of these block milestone 1.

1. **Art direction.** "Ink and ember" (dark cel-shaded bodies, glow as accent) or full cel anime
   colour. Decided by looking at both on the showcase page in milestone 1.
2. **Carried-over rules.** Section 2 assumes the preferences from earlier projects still apply to this
   one, including the removal of floating words like "STAGGERED" and "ENRAGED". Say if any should not.
3. **Fight length.** Planned at 3–4 minutes for the first bosses, rising to 8–9 for the last. Earlier
   multiplayer raids ran 8–10; this is shorter because bosses here are meant to be refought.
4. **Grades are earned by play, not chance.** On 2026-11-30 the user decided that raising a boss should
   be a chance that several factors can raise. v0.15.0 does this (see `05-progression-gear-jobs.md`).
   Grades are still earned by play.
5. **Sound.** Synthesised for now. Recorded effects are on the "later" list.

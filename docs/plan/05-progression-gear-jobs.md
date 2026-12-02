# Progression, Arise, gear and jobs

**Sections 2, 3 and 4 are approved and built (v0.15.0).** See "As built (v0.15.0)" at the end. **Gear
(section 5) was chosen by the user, together with crafting, and built in v0.19.0. Jobs (section 6) are still a proposal.** Written on 2026-11-30, after
v0.14.0, when the user asked for this:

> "ashfang should be buffed a bit, i think! i think progression should be slowed down a bit overall. i
> think that we need it to not guarantee that the player can change rez the boss, it should be a chance
> that can be raised based on a few factors. i want there to be unique gear as well. and job change
> quests with specific job moves. plan it out and tell me"

"Arise can fail" is the user's decision. They approved the v0.15.0 numbers with "Yes, build it". The
rest are suggestions. If this file disagrees with the others, its built parts win now, and the rest win
once the user approves them.
Job masters and their trials will be designed later and kept out of this file, to avoid spoilers.

---

## 1. How the four parts affect each other

- **More fights mean more XP.** When Arise can fail, players fight each boss more often. In the model, if
  each level needs 1.5 times the XP and players clear each gate twice, they leave the gates at levels 4,
  6 and 8. Today, one clear of each gives 4, 5 and 7. **So 1.5 times wouldn't slow them down.** Twice
  the XP and two clears of each gives 4, 5 and 7.
- **Slower levels make bosses harder.** See section 3 for Ashfang. The Warden and Vael were mostly
  tested with 50 attack, more than players would have at these levels.
- **Arise is luck, and gear isn't.** Every Arise chance is shown, each miss raises it, and it always
  reaches 100%. (Gear was going to be luck too, until v0.19.0.) Gear adds new effects, with only small stats, so it doesn't undo the slower levels.

## 2. Slower progression

| | Now | Proposed |
|---|---|---|
| XP needed per level | `50 × level^1.6 + 30` | Twice that |
| Level after the first Ashfang clear | 4 | 3 |
| Level after leaving the three gates, one clear of each | 4, 5, 7 | 3, 4, 5 |
| Level after leaving the three gates, two clears of each | 5, 7, 9 | 4, 5, 7 |
| Stat points per mastery feat | 2 (the original plan said 1) | 1 for feats earned from now on |
| Suggested level, Chapel and Hall | 7 and 9 | 4 and 5, to be confirmed by play |
| Vital Thrust and Cyclone Cut | levels 6 and 9 | levels 5 and 7 |
| Wolves that Ashfang calls | give XP | give no XP, so they can't be farmed |

Why those choices:

- **Skills unlock at lower levels.** Level 6 would need 3,510 XP. The first clear of all three gates
  gives 3,069, so players could beat every boss without getting Vital Thrust. Later skills will need
  new levels too.
- **Keep 3 stat points per level.** Changing that would affect points already spent.
- **Talent points come from quests as well as levels.** The first job quest gives 2. After two clears
  of each gate and that quest, a player has 8 talent points. Today, two clears of each also gives 8
  (at level 9).
- **No XP penalty for repeating a boss.** Failing Arise shouldn't cost the player twice.
- **Suggested levels are only advice.** They don't lock gates; rank does.
- **Saves are safe.** Nobody loses levels, points, feats or shadows. Current XP carries over.
- **Retune the Warden and Vael for the new levels.** Keep their 3 to 4 minute target and their warning
  times. They may need less health, but shouldn't feel easier.

These totals cover road enemies and bosses. They leave out wolves Ashfang calls and Thralls the Warden
raises. They don't limit how often players fight.

## 3. Ashfang

**Make him tougher mainly through his patterns, not his health.** Today, the road takes a new hunter to
level 3. With twice the XP needed, they would reach him at level 2. With every point in Strength, that
means 18 attack instead of 24, so the fight already takes about 33% longer. With 10% more health it
takes about 47% longer. With 25% more it would be 67% longer, which is too much for the first boss.

| Change | Now | Proposed |
|---|---|---|
| Health | 7,600 | 8,400 (about 10% more) |
| Damage | | 15% more |
| Openings between attack sets, Acts II and III | 0.8 to 1.2 s | 0.65 to 0.95 s |
| Snap, Acts II and III | two bites | two bites, then a clearly delayed third |
| Charge, Act II | one at a time | two in a row in one set, with the second outlined |
| His cage call, which strong characters can skip | fifth set in Act I, fourth in Act II | within the first three sets of both acts |

- **Keep Act I's speed and openings,** so new players can learn. Only its damage, his health and where
  his cage call comes change there.
- **Don't shorten warnings.** The third bite gets its own head movement and sound.
- **Keep the long openings** when he's dazed or buried under a cage.
- **Goal:** a 3 to 4 minute first clear in one to three tries. Check with bots, then with the user's times.

## 4. Arise can fail

### The power and the boss are separate

**The first Ashfang kill always unlocks Arise.** Otherwise, one unlucky roll would lock the player out of
shadows and Authority. Ashfang can still resist. If he resists that first time, one of his fallen wolves
rises instead as a Fangling. This happens once. Existing saves keep every shadow they have.

### The chance

Each kill gives one try. The total and what makes it up show before the player holds F.

| Factor | Adds |
|---|---|
| **The boss** | Ashfang 25%, Bell Warden 20%, Vael 15%. Later bosses start at 10% to 15% |
| **How well you fought** | 0.3% per Dominance point, up to 30% |
| **Mastery** | 3% for each of that boss's feats you've earned, including in this fight, up to 15% |
| **Toller's Candle** | 10% if this charm was worn for the whole gate run, so it takes your charm slot |
| **Grudge** | 15% for each time that boss has resisted you, until it rises |

The total can't go over 100%. Hunter level and jobs don't affect it, so nobody has to over-level or
switch jobs for a try.

| Example: Ashfang | Chance on each kill | Average kills | Most |
|---|---|---|---|
| 0 Dominance, no bonuses | 25, 40, 55, 70, 85, 100% | 2.5 | 6 |
| 40 Dominance | 37, 52, 67, 82, 97, 100% | 2.1 | 6 |
| 70 Dominance and 2 feats | 52, 67, 82, 97, 100% | 1.7 | 5 |
| 90 Dominance, 5 feats and the candle | 77, 92, 100% | 1.3 | 3 |

For Vael, the same examples average 2.9, 2.4, 1.9 and 1.4 kills, and never take more than 7. Each
example assumes the same Dominance, feats and charm for every kill. The Dominance scores are only
examples, not measured averages.

### Rules

- **Only getting a shadow for the first time is luck.** Beating its grade later still always upgrades
  it, so skill decides the grade and a weak first shadow isn't permanent.
- **A failed try costs nothing else.** XP, gear, feats, link skills and progress are all kept.
- **Reloading can't change the result.** It is rolled and saved as soon as the boss dies. If it fails,
  Grudge goes up then. If the game closes after a success, the shadow is still waiting to be raised.
- **Souls from ordinary enemies don't change.** They are already a chance drop, and can always be raised.
- **The scene needs to make failure dramatic.** The flame pulls at the body, and it fights back. Success
  leads into the existing Arise scene. Failure gets its own ending, with the Grudge shown by a mark on
  that boss's card instead of words. Design that ending with the user's no-spoiler rule in mind.

## 5. Unique gear

**Built in v0.19.0, with crafting.** The user had said "in a future crafting system im gonna make crafting deal with
broken parts for the best crafts". On 2026-12-01 they chose "Gear + crafting": materials from enemies and bosses, parts
you broke when you win, all ten items made in the hub, the best ones from broken parts, and no luck. This replaces the
random drops planned here before. **The exact materials, costs, numbers, names, stats and layout are suggestions the user
hasn't decided.**

- **Three slots:** weapon, armour and charm. Each item is named, made once, and changes how you play. No random
  stats, and no upgrade levels.
- **Grave Salt:** each road room is worth 30, whatever its goal. It's paid out with the room's XP, and anything left is
  paid when the doors open. Called-in enemies give none, so it can't be farmed. Salt is kept after a defeat.
- **Keepsakes:** Ashfang, the Bell Warden and Vael each leave one per win (Kennel Ember, Drowned Bronze, Broken Oath).
- **Parts:** each part broken in a fight gives one of that part when you win. Weapons and armour always need them, and
  charms never do.
- **Parts that nothing uses yet** (Silk's, Thole's and Eschar's) are counted quietly in the save as `boss.part`, for later
  recipes. They aren't shown. Those three bosses have no keepsake or items yet. Fights won before v0.19.0 don't count.
- **Nothing is gathered** in trials, the bestiary or the boss lab.
- **Stats:** a weapon gives 2 attack and armour gives 28 health (two stat points each). Charms give none.
- **Gear is changed only in the hub.**
- **Looks:** each weapon has its own blade and slash colours. Armour changes his coat and one clear part of his
  outline, in all eight facings. The scarf always stays. The Empty Helm is closed and hides his
  face and hair (the user chose to keep it closed). The other two sets leave his face uncovered. Gear never changes an attack's reach or timing,
  except that Broken Leash replaces one light attack with its own.

| Item | Slot | Cost | What it does |
|---|---|---|---|
| **Alpha's Tooth** | Weapon | 120 salt, 1 ember, 2 fangs, 1 shackle bone | Heavy attacks bleed for 15% of their damage over 4 s. Another one deals the rest at once and starts a new bleed |
| **The Clapper** | Weapon | 160 salt, 1 bronze, 2 bell shards, 1 reel link | A heavy attack leaves a silent echo (6 s, up to 3). One that touches echoes rings them all: 1.3 × attack and 6 Stagger within 150 |
| **Oathless** | Weapon | 200 salt, 1 oath, 2 gauntlets, 1 halo shard | A perfect dodge fills your pips (8 s cooldown) |
| **Kennel Hide** | Armour | 120 salt, 1 ember, 2 manes, 1 shackle bone | Half damage if hit within 1.2 s of a dash (8 s cooldown) |
| **Warden's Plate** | Armour | 160 salt, 1 bronze, 2 helm plates, 1 reel link | After 3 s without a dash, the next hit deals 30% less and can't push you |
| **The Empty Helm** | Armour | 200 salt, 1 oath, 2 visors, 1 halo shard | After a perfect dodge, that enemy's next hit within 8 s deals half damage |
| **Broken Leash** | Charm | 100 salt, 2 embers | After running for 2 s, your next light attack is a pouncing cut (2 × attack) |
| **Loose Chain** | Charm | 140 salt, 2 bronze | Light and heavy attacks: far hits deal 50% more Stagger, close ones restore 3 more mana |
| **Dead Sun** | Charm | 180 salt, 2 oaths | Each different heavy attack lights a sword. With four, your next skill is free to start and deals 40% more |
| **Toller's Candle** | Charm | 200 salt, 1 bronze | +10% Arise chance. Road enemies are drawn to your shadows. Bosses still aim at them about 10% of the time |

**Making all ten** takes 1,580 salt and 13 boss wins (4 Ashfang, 5 Warden, 4 Vael), if every part needed is broken in
those wins. The salt is the longer part: about 16 runs.

**What changed from the old plan:** the Clapper no longer needs a greatblade and doesn't copy Resonance. Warden's
Plate no longer needs water. The Empty Helm replaces Broken Crest, which only worked in clashes. Tollers don't leave
wicks, because Tollers don't appear every run, and that would be luck.

### 5b. The gear rework (v0.22.0, from the user's notes of 2026-12-02)

The user's handwritten notes changed the rules above. **Their decisions:** small enemies drop materials by chance; every
weapon and armour needs at least one special boss drop, at **30%, plus 10% for each miss, never shown to the player**
("so they can feel lucky"); salt drops from enemies too, and rooms stop paying fixed salt; weapons change the L×4 heavy
finisher (L×3 and L×4 heavy were both Gravebreaker) and bring new effects; armour is defensive stats and passives; charms
are unique effects made from other sources. Everything below that isn't one of those is Claude's suggestion.

- **Drops.** Any road enemy that dies (not a shadow and not one raised by Gravecall) may drop salt (about half the
  time, more from bigger enemies) and its gate's basic material (about one in five): Ash Pelt (kennel), Chapel Silt,
  Raw Silk, Oath Rust and Lamp Glass. Each room and floor has a ceiling, so a goal that keeps calling enemies can't be farmed.
- **Keepsakes** (Kennel Ember, Drowned Bronze, Broken Oath, and new: Heartsilk, Cold Lamp, Red Pinion) are now the
  special drop: 30% a win, +10% for each win without one, back to 30% once it drops. Broken parts are still certain.
- **Charms** need no boss drop: salt and basic materials only.
- **Armour** also takes 6% off every hit, on top of its health.
- **Each weapon has its own L×4 heavy finisher.** The plain sword keeps the big Gravebreaker.

| Weapon | L×4 heavy | Passive |
|---|---|---|
| Alpha's Tooth | **Feral Pounce**: a low leap that lands in three claw cuts. Bleeds burst, and new ones start | Heavy attacks bleed (as before) |
| The Clapper | **Great Toll**: the blade hauled down like a bell rope. Rings every echo in the room and leaves new ones | Echoes (as before) |
| Oathless | **Oathbreaker**: a huge rising backhand. Right after a perfect dodge it deals 50% more and keeps 2 pips | Perfect dodge fills pips (as before) |
| **Widow's Needle** (Matron Silk) | **Widow's Line**: a long thrust that drags small enemies in and threads everything it hits to full | Light attacks wind threads (up to 5); a heavy attack cinches them for extra damage and Stagger |
| **The Long Watch** (Thole) | **Last Watch**: an overhead cut that sends a wave of lantern light along the floor | 20% more damage to enemies under half health |
| **Red Pinion** (Eschar) | **Bloodwing**: a wide spin of red feathers that heals him a little | Heavy attacks heal 4% of their damage; under 40% health his hits deal 15% more |

New armour sets for Silk, Thole and Eschar aren't in this build (each needs a full redraw in eight facings).

## 6. Jobs

### Rules

- **One quest, one job at a time.** Start with three jobs: a timing fighter, an assassin and a summoner.
  Build and playtest them one at a time.
- **You can earn every job and swap for free in the hub.** Losing a job forever over one choice wouldn't
  add to the fun. Talents aren't tied to jobs, so any branch should work with any job. **Some talents
  need a version for each weapon.** For example, Fifth Light adds a fifth light attack, but Nightfang
  already has five. Before building a job, list every talent that depends on its weapon or a changed
  finisher, and make sure none becomes useless.
- **Each job adds five things:** a job gauge with its own shape, a changed finisher, two job skills and a
  burst on **X**. Job skills use the existing Q, E, R and T slots. Nightfang also changes the weapon.
- **X is free.** The old plan used it for weapon swapping. Jobs now choose the weapon, so this plan drops
  weapon swapping and its swap attacks. **V** stays reserved for the planned Monarch's Domain.
- **The job gauge fills in several ways and pays for X.** It's always visible, and the hunter looks
  different when it's full. The four pips don't change. Authority is still for shadows, so these two
  gauges have different uses.
- **Each job has its own silhouette:** outfit, stance, trails and sounds. Don't reuse another game's job,
  character or look.
- **Jobs should be equally strong.** If one is weak, buff it. Don't nerf the strong one. Test every job
  with and without shadows.

### The first three jobs

**Stillblade: timing and counters (longsword)**

| | |
|---|---|
| Gauge | **A pool of still water.** Counters, perfect dodges and hits made right after an enemy attacks fill it. Getting hit spills some |
| Changed finisher | **Settling Cut** replaces the three-pip finisher. He stands still and delays the cut. If an enemy swings during the wait, he counters |
| Skill | **Parting Cut.** A vertical slash that cuts a gap in rings, waves and projectiles. It doesn't stop body attacks |
| Skill | **Hanging Cuts.** Leaves up to three cuts in the air. His next finisher sets them all off |
| X, **Mirror Calm** | For 6 s, his lights become slow, wide cuts, and each one counters blue flashes. Getting hit ends it early |

**Nightfang: speed and position (Twin Fangs)**

| | |
|---|---|
| Gauge | **A pair of closing jaws.** Back hits, dashes through enemies and attacks from a new side close them |
| Changed finisher | The whole Twin Fangs set, already in `02-combat-and-skills.md`: five quick lights, finishers that pass through the target, and dashes that cost only one pip. Its four-pip finisher is also called Severance, which clashes with a Blade talent, so **rename and redesign** it |
| Skill | **Hook Fang.** Throws a dagger. Press again to pull yourself to it and cut whatever you pass through |
| Skill | **Smoke Bite.** A short burst of smoke. Your next hit from inside it counts as a back hit |
| X, **Feast** | Circles one enemy and hits it from eight sides, then comes out behind it. It misses if the target leaves the marked area |

**Gravebinder: commanding the dead (longsword and grave chain)**

| | |
|---|---|
| Gauge | **A gravestone with five names.** Shadow hits (with a limit), finishers next to a shadow and shadows that fall add names. Finishers also add names when you have no shadows |
| Changed finisher | **Grave Chain** replaces the two-pip finisher. A chain comes out of the floor and hits a line. It catches small enemies; on bosses it adds Stagger |
| Skill | **Grave Hand.** A huge hand comes out of the floor and holds a small enemy. A boss only turns more slowly |
| Skill | **Last Order.** One shadow rushes in and bursts, then has to re-form. Without a shadow, a small grave spirit does it |
| X, **Open Graves** | For 8 s, up to six ghosts of enemies from this run fight beside you. Early in a run, a few plain grave spirits fill in |

**Check this against v0.16.0 first.** Mixed squads are back, so this design fits again. **But Gravecall now
does most of what Open Graves was for:** it raises up to 12 of the nearby dead for 10 s. Before building Gravebinder, either
give it a different X, or make Open Graves change Gravecall. **Ask the user.**

Grave spirits and ghosts have fixed health and damage. They never use the hunter's stats. Don't let
Gravebinder copy Shadow Exchange, Formations or other Sovereign talents.

**Later ideas, not planned yet:** Duskweaver (spells; its gauge is a model of the planets) and Ironmourn
(greatblade and heavy armour; its gauge is a forge bellows). At B-rank, every job could have a second
quest that changes its X and its look.

### The quests

1. **Altars.** At D-rank, beating the Bell Warden for the first time opens a Hall of Altars in the hub.
   The altar for each job that has been built lights up, where players can **try its moves** safely.
2. **Deeds.** Three for each job, done during normal gate runs. They test skill instead of kill counts:
   - *Stillblade:* land six counters, beat a boss while taking no more than five hits, and break a
     boss's stagger check.
   - *Nightfang:* land 40 back hits, do 10 perfect dodges, and break all three parts in one boss fight.
   - *Gravebinder:* raise five shadows from ordinary enemies, use six shadow signatures, and beat a boss
     with at least two shadows still standing. If you have no room for more, count existing shadows.
3. **A lost room.** Finishing the deeds adds a hidden room to one of the gates. It is a short fight or a
   small discovery, with a relic at the end. Each job gets its own kind of room, without a logic puzzle.
4. **The master.** The player fights the job's master alone with that job's moves. Losing costs nothing.
   The master is original, not a recoloured hunter (the exam already does that). Each has a full set of
   moves, their own look and one staged moment. **Don't spoil the master or the trial.**
5. **Reward.** The job, its outfit and weapon, and 2 talent points for the player's first job only.
   Earning another job gives 1 stat point, so collecting them all isn't required.

Deeds count across runs, save straight away, and show in the hub. They don't appear as fight
instructions. Don't make them about ordinary kills.

## 7. Build order

**One build at a time. The user plays each before the next one starts.** This replaces milestone 7's job
trial and Twin Fangs, and milestone 9's forging. Raising ordinary enemies is already in the game. The
Sovereign branch moves to the Gravebinder build.

| Build | Size | What's in it | Main question for the user |
|---|---|---|---|
| First | | The user plays v0.14.0 | Is this fun enough to build on? |
| v0.15.0 | M | Slower levels, the Ashfang buff, Arise chance, its failed ending, and retuning the Warden and Vael | Does a failed Arise feel exciting or annoying? |
| v0.16.0 | L | **Built:** mixed squads, stronger bosses, Matron Silk, hordes and Gravecall (the user's requests; see `04-build-order.md`) | Do the hordes feel good? Are Silk and Vael hard enough? |
| v0.17.0 | L | **Built:** Thole, the Long Stair and its three enemies, bosses that rarely aim at shadows, and shadow damage numbers (the user's requests) | Is Thole harder than Vael by the right amount? |
| v0.18.0 | L | **Built:** Eschar, the C-rank promotion boss (from the user's notes) | Is Eschar harder than Thole by the right amount? Does solo feel right? |
| v0.19.0 | L | **Built:** three gear slots, ten items, their looks, materials and the Forge | Does each item change how you play? Does crafting take the right time? |
| v0.21.0 | L | The Hall of Altars, the quest system and the first job with its master | Does it feel like a new way to play? |
| v0.22.0 | L | The second job, its quest and its master | Does it feel different from the first? |
| v0.23.0 | L | The third job, its quest and its master. Gravebinder's build adds the Sovereign branch | Which one do you want to main? |
| Then | | The rest of `04-build-order.md` | |

Each of these builds changes the save, so it needs its own save update and tests with old saves.

**Checks for v0.15.0:**
- Compare thousands of simulated Arise tries with the odds above.
- Test reloading before and after a try, with both results.
- Check saves with and without each shadow, and that the first kill always unlocks Arise.
- Run bots at the new levels with Strength and mixed builds, then check the length of each boss fight.

## 8. Decisions for the user

1. **Arise:** approved and built. The question now is how it feels: exciting or annoying?
2. **Jobs:** swap freely after earning them, or lock the choice? This plan recommends free swaps.
3. **First job:** Stillblade, Nightfang or Gravebinder? This plan recommended **Gravebinder**, because
   commanding shadows is the heart of the game. Since Gravecall, its X needs another look first (see
   section 6).

---

## 9. As built (v0.15.0)

Built and checked on 2026-11-30. Not yet played by the user. They said to build it before they had
played v0.14.0.

- **Progression, as planned.** Save version 6. Old saves keep their levels, XP, points, feats, rank and
  shadows. Shadows need twice the XP too, because their XP cost is based on the hunter's. If Ashfang has
  already been beaten, Arise unlocks. A skill the new levels have just unlocked goes on a free key.
- **Ashfang, as planned.** The third bite comes 1.4 s after the second on his clock, which runs 12%
  faster from Act II. He rears up first, with his own sound, and is open for 0.8 s afterwards. The cage
  call is the third set in Acts I and II. His burning floor's damage didn't change.
- **Arise** is in `js/boss/arise.js`. Each boss's own chance is `will`, in `BOSSES`. Toller's Candle
  was added with gear, in v0.19.0.
  - *Saved results.* The result is saved as the boss dies. `grudge` counts refusals by boss. `owed` holds
    any shadow won but not raised yet. If the game closes first, that shadow joins the roster on the next
    load, with a message. The plan had it wait to be raised by hand, but this is simpler and can't be
    lost. Closing early during a guaranteed grade upgrade is safe too; before, the upgrade was lost.
  - *The scene.* Every boss's own Arise scene runs on a clock, so the fight for the shadow moves that
    clock forward and back. New bosses get it for free. A win and a loss look the same until the last
    moment. The hunter now moves during it, and goes to a clear spot first. **Don't describe or show how
    a failure ends before the user has seen one.**
  - *Screens.* The prompt shows the chance and what it's made of. The results show the least the next
    chance can be. Mastery shows the current range, one scar per refusal, and a tooltip with the maths.
- **The Bell Warden** has 12,000 health (was 13,000) and does 85% damage (`might`). Nothing else about
  him changed. **Vael didn't change.**
- **Bots:** 12 fights at each of two attack rates (attacking 30% and 50% of the time). Each bot started
  at the level and points a hunter should have on arrival. The old build's bots used its own arrival
  levels. Two Vael fights didn't load, so his new wins are out of 11.

  | Boss | Old wins, at 30% / 50% | New wins, at 30% / 50% | Typical winning time at 30%, old to new |
  |---|---|---|---|
  | Ashfang, first try (level 2, 3 points) | 11 / 12 of 12 | 7 / 9 of 12 | 162 to 195 s |
  | Ashfang, second try (level 3, 6 points) | (not tested) | 10 / 12 of 12 | 184 s |
  | Bell Warden (level 4, 11 points) | 5 / 11 of 12 | 5 / 11 of 12 | 158 to 172 s |
  | Vael (level 6, 19 points) | 12 / 12 of 12 | 10 / 11 of 11 | 151 to 184 s |

  Without changes, the Warden won more often at the new levels. Cutting only his health, or only his
  damage, didn't bring the slower bot back to its old win rate. A person will have different results.
- **Not changed:** the Dominance time targets and the time feats. They were set for stronger hunters, so
  check them after the user has played. Shadows still gain their abilities at the same levels, so those
  now come later.
- **Framing.** The hunter always stands to one side of the body. If he's too far away to get there in
  time, the scene starts with a quick cut to him nearby. Once the boss rises, the camera fits them both
  between the word and the box below. The chance screen looks lower, so its window doesn't cover the body.
  In both, the camera can go past the top and bottom of the room. It glides back inside (`freeY` in `Cam`).
- **Checks:** 343 rule checks, the playthrough, 85 screens, 64 long fights and the bots all passed. Two
  screens passed only when rerun, after the test server dropped scripts. Raising a boss takes 2.7 to 4.7 ms
  a frame on average on this computer when it's quiet, and the chapel runs as fast as it did in v0.14.0.
  Every ending was filmed with the final framing. In each gate, rules check that the boss's head and the
  hunter's feet stay in the shot, from eight directions, at the walls and from far away.
- **Simulated odds:** 20,000 players for each of six cases. All matched the plan's averages within 0.03
  kills, and nobody needed more kills than its maximum.

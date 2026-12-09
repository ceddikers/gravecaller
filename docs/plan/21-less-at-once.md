# Plan 21: Less at once

Written 2026-12-09, after a review of the whole game on a fresh save.

**Goal:** a new player meets one new thing at a time, never sees a menu that does nothing, and never
has to read a wall of text mid-fight. Almost no content is deleted. Most of the work is hiding
things until they are usable, spreading unlocks out, and using one name per thing.

**How to read this:** ten builds, in the order I would do them. Each build is one version, can be
pushed alone, and lists what changes, where, and how to check it. Builds 1 to 6 need no design
decision from you. Builds 7 and 8 are the real cuts and each has choices marked **YOUR PICK**.
Builds 9 and 10 are housekeeping the player never sees.

Rules that apply to every build:

- Old saves keep everything they have. Hiding rules only ever look at what a save has done, so a
  save that is already at B rank sees exactly what it sees today.
- Every build adds a check to `tools/check.html` for what it changed, and a CHANGES entry.
- No spoilers: a hidden thing shows nothing at all, not a locked row and not "? ? ?".
- Take the next free version number from `git log` at build time (other sessions share the folder).

---

## Build 1: New-player bugs

Three bugs and one broken link, all reachable in the first five minutes.

| # | Bug | Where | Fix |
|---|---|---|---|
| 1 | The Forge tab crashes at level 1: no item is known yet, so `Hub.item` is undefined and line 16 reads `.slot` of nothing | `js/ui/forge.js:13-16` | When `known` is empty, draw the panel with one line ("NOTHING TO FORGE YET. Bring materials back from a gate.") and return. Build 2 then hides the tab anyway; keep the guard. |
| 2 | New Game can crash on its first frame: the opening draws the hunter before his rig has a pose (`J` is null until the first 1/120 s step has run) | `js/ui/opening.js:127-133`, `:164-165` | In `start()`, run one `h.rig.update(STEP)` so a pose exists, and make `heroArt()` return `[HERO.x, HERO.y]` when `J` is null. |
| 3 | The AUTHORITY tip never shows: two tips are both named `crown`, and Vorn's overwrites it | `js/ui/tutor.js:41` and `:68` | Rename Vorn's to `vornCrown`. Old saves that already saw `crown` saw Vorn's tip, so also add: if a save has `tut.crown` and has beaten Vorn, copy it to `tut.vornCrown` and clear `tut.crown`. |
| 4 | Animation Showcase on the title opens a blank page (it loads 35 scripts pinned at v0.19 and dies on `memCharges`) | `showcase.html`, `js/ui/title.js:34,49` | Remove the title entry. Keep the page as a dev tool only. (The Bestiary's WATCH already does this job for players.) |

**Checks to add:** open every System tab on a fresh save; start the opening with a 0 ms first
frame; assert no two tips share a key (compare the count of keys in the source text with
`Object.keys`).

---

## Build 2: Show a thing only when it does something

Today a level-1 hunter sees 7 System tabs, 7 stations and a Controls page that explains shadows.
After this build he sees what he can use.

### One place for the rules

Add `js/data/shown.js` with one function per thing, each reading only the save. Every menu, station
and tip asks these, so the rules cannot drift apart.

| Thing | Shown when | Today |
|---|---|---|
| System tab STATUS, SKILLS, CONTROLS | always | always |
| System tab FORGE | at least one item is known (`itemKnown`) | always |
| System tab THRONE | first Ashfang kill (`throneOpen`) | always, "THE THRONE SLEEPS" |
| System tab MASTERY | first boss fight reached (win or lose) | always |
| System tab SHADOWS | first shadow owned | always, "NO SHADOWS YET" |
| Station: the Gate, the Slate, the yard ring | always | always |
| Station: the Forge | same rule as its tab | always |
| Station: the Chest | at least one material owned | always |
| Station: the Seat | same rule as the Throne tab | always |
| Station: the Desk | same rule as the Mastery tab | always |
| Station: the Low Gate | D rank and at least one shadow | always; opens the empty Shadows tab |
| Slate drills BLUE, GRAB, Gravecall | counter tip seen / first grab taken / Gravecall owned | all 6 always |
| Controls rows F TAP, F HOLD, F NEARBY | first shadow owned (the in-run keys box already does this, `js/ui/ui.js:209`) | always |
| Controls row "pips" wording | see build 5 | n/a |
| Mastery: Dominance, chance to rise, shadow grade table | first Arise roll seen | always |
| Mastery: the Roll line | Roll open (4 bosses beaten) | locked line shown |
| Title: BESTIARY | at least one entry met | always |
| Bestiary rows | met or beaten only; drop every "? ? ?" row | 18 + 11 mystery rows on a fresh save |
| Throne: veiled skill sockets | hidden until the skill is owned | veiled nodes show how many skills exist |
| Gate tip "CHOOSING A GATE" | drop the Red Gate sentence; the `red` tip already covers it when a Red Gate opens | mentions Red Gates on the first visit |

Files: `js/ui/hub.js:7` (tab list), `js/world/home.js:71-85` (stations), `js/ui/ui.js:478-515`
(Mastery and Controls), `js/world/yard.js:55-62`, `js/ui/bestiary.js:204-207`, `js/ui/title.js`,
`js/ui/throne.js:323,429`, `js/ui/tutor.js`.

### How a hidden station looks

An integrated room, dark and shut, not a gap: the Forge cold with no fire, the Seat under a cloth,
the Low Gate bricked over, the Desk bare. No prompt and no name when you walk up. Each gets a short
reveal the first time you come home after its rule turns true (fire lights, cloth pulled, bricks
gone) with its existing first-time tip. One reveal per visit home; if two are owed, the second waits
for the next visit.

### Check

Fresh save: 3 tabs, 3 stations, 0 Bestiary rows. Save after one Ashfang kill: Throne, Seat, Mastery,
Desk, Shadows appear. A B-rank save: identical to today.

---

## Build 3: Spread the first-kill unlock, and stage the Throne

Today the first Ashfang kill hands over about a dozen systems and roughly 100 talents in one moment.

### New unlock order

| When | Opens |
|---|---|
| First Ashfang kill | Arise and the first shadow, Command (tap F only), Riposte, the Throne with **Blade and Phantom** only, fight grades |
| Second time home after that kill | FIGHT AGAIN at the Desk, the D exam on the gate list |
| First shadow reaches level 2, or the second boss shadow is owned | Authority, the crown and signatures (hold F), Throne **Sovereign** and the shadow ring |
| Bell Warden beaten | Gravecall, Omens (for gates already beaten), Throne **Vessel** |
| D rank | Throne **Tempering**, Dispatch, pair skills (as now) |
| Third link skill learned | Throne **Skills** tab (skill versions) |
| C rank | job pick, Path tree, Throne **Umbra** (as now for the first two) |

Notes:

- Talent points earned before a tree opens are banked, exactly as they are before the first kill
  today. Nothing is lost, and the free reset in the hub stays.
- Each tree gets a `shown(save)` rule in `js/data/talents.js` (today every tree is `open: true`,
  lines 204-312). The Throne tab bar draws only shown trees (`js/ui/throne.js:146`).
- A save that already has points spent in a tree always sees that tree, whatever the rule says.
- Each newly opened tree gets its one first-time tip. Blade, Phantom, Tempering and Skills have none
  today; add them (two lines each).

### Check

Walk a bot save through each trigger and assert the Throne tab count: 0, 2, 3, 4, 5, 6, 7 (8 or 9
with a job). Assert no talent point is lost across each step.

---

## Build 4: Calmer teaching

About 25 tips, each a full-screen pause, can fire before the first boss dies. Some fire back to
back, and the longest is about 90 words.

1. **A gap.** At least 25 seconds of play between two pausing tips; a tip that is owed waits in a
   queue (`js/ui/tutor.js:213` takes one per frame today with no gap). Never queue more than 3; the
   oldest low-priority one is dropped into the Help page unread, marked NEW.
2. **Two kinds of tip.** PAUSE tips stop the game (things that will kill you if you miss them: dash,
   red floors, potion, blue counter, knockdown, a boss mechanic). NOTE tips are a small card at the
   screen edge for 6 seconds that does not stop anything (map, anchor, hall, grave light, fire,
   champion, statuses, level up, shop). Tag every tip `kind: 'pause' | 'note'`.
3. **First run diet.** On the first kennel run only: move, light attack, heavy attack, dash, skill,
   potion, anchor, memories, boss, parts. Everything else waits for the second run or its first real
   use after that.
4. **Split the long ones.** No tip over 35 words. `knocked` (about 90) becomes two: what happened,
   then GET UP the first time the key is usable. `link` (about 65), `statuses` and `enrage` (about
   50) are cut down to what it does and the number.
5. **A HELP tab** in the System window, replacing CONTROLS as a tab (controls become its first
   page). It lists every tip already seen, grouped (Fighting, Gates, Home, Shadows, Bosses), to
   re-read at any time. Unseen tips are not listed. This replaces "SHOW ALL AGAIN" as the main way
   back to a tip; keep that option too.
6. **Missing tips.** Add: gilded memories, memory pairs, the Arise roll (Dominance and chance),
   pair skills, choosing a job, motes/threads, hits from behind, trading spare materials, START ON
   FLOOR 3, the Roll, the level 12/16/19 heavy-attack choice. Each is two lines with exact numbers.

### Check

Bot plays the first kennel run: count pausing tips (target 10 or fewer) and assert the shortest gap
between two is 25 s or more. Word-count check on every tip (35 or fewer).

---

## Build 5: One name per thing

Your rule is one name per thing, plain words, exact numbers. These are the clashes found. The left
column is my recommended name; say if you want another.

| Keep | Stop using | Where it clashes |
|---|---|---|
| **pips** (the four lights a light attack fills) | "chain" for the same thing; "finisher" for the fourth heavy attack | `js/ui/ui.js:133,509`, `js/ui/hub.js:269`, `js/data/memories.js:179`, `js/world/goals.js:334`, `js/world/yard.js:56` |
| **heavy attack** always, with its name after it | "finisher" | same lines |
| **marked enemy** (the named, stronger one in a room) | "champion" for an enemy | `js/ui/tutor.js:119`, `js/boss/gates.js:82`, `js/world/omens.js:13` |
| **boss shadow** | "champion" for a shadow | `js/ui/hub.js:399` |
| **shadow tier**: Common to Marshal | "grade" for shadows | `js/data/data.js:14` and every shadow screen |
| **fight grade**: D to SSS | bare "grade" | `js/boss/grade.js:12`, results, gate card (`js/ui/gates.js:113-116`) |
| **anchor** | "splinter", "Gate splinter" | `js/ui/tutor.js:102-104`, `js/world/floor.js:684` |
| **soul** | "flame" for the same pickup | `js/ui/ui.js:513`, `js/ui/hub.js:378`, `js/ui/options.js:80` |
| **XP** | "experience" | `js/ui/ui.js:266`, `js/ui/hub.js:411` |
| **Grave Salt** | bare "salt" | `js/boss/gates.js:82`, `js/ui/hub.js:110` |
| **memory** (run power from a fallen hunter), **boon** (the other run powers) | "gift", "MARK OF" | `js/ui/tutor.js:108`, `js/ui/run-ui.js:306`, `js/ui/ui.js:50` |
| **challenges** | "records", MASTERY as a third word for the same tab | `js/ui/hub.js:7`, `js/ui/tutor.js:148,153` |
| **SYSTEM** (the C window) | "Status" in the pause menu, "Status and level-up screen" | `js/ui/options.js:315`, `js/ui/ui.js:515` |
| "three per run" | "three a gate" | `js/ui/tutor.js:25` |

Stations and their windows get the same name. **YOUR PICK** (I recommend the first):

- A. Rename the windows to match the rooms: THE SEAT, THE DESK. The word Throne stays for the trees
  inside ("the Throne's talents").
- B. Rename the rooms to match the windows: THE THRONE, MASTERY.

Also in this build:

- **Exact numbers** where the text is vague and the data has the number: "a few seconds", "rest a
  while", "it has a cooldown" (`js/ui/tutor.js:23,55,89`); "bigger, hits harder, pays more" (`:120`,
  `:126`); the Omens "far more often" and "hit harder" (`js/world/omens.js:20,23`).
- **Leftover flavour lines** out: `js/ui/tutor.js:36,93,96`, `js/ui/options.js:54`,
  `js/ui/bestiary.js:282`.
- **Key names from the binds**, not typed in: "Right click / left click" at `js/ui/hub.js:263`.
- **"units"** for distance becomes a plain measure ("about 4 hunter lengths") or is dropped where
  the number does not help a choice (`js/data/bossskills.js:29` and the skill sheets).
- **Long descriptions.** No description over 40 words: 34 talents, 17 gear pieces, 5 level skills,
  4 link skills and 10 Ronin entries are over 25 today (longest 59, `js/data/levelskills.js:50`).
  Rule for the rewrite: first line says what it does with its number; anything after that goes on a
  MORE line that only shows on hover or when selected.

### Check

A word list in `tools/check.html`: fail if any player-facing string contains a retired word
(finisher, splinter, experience, records, gift, champion used for an enemy, and so on), and fail on
any description over 40 words.

---

## Build 6: Early bosses meet you one move at a time

The curve is upside down: Ashfang can use 12 different moves in his first phase and the Bell Warden
about 20, while Thole uses 5, then adds 7, then 2. The moves added in later passes all landed in
phase 1. No move is deleted here; they are re-dealt.

### The rule (add to `docs/plan/03-bosses.md`)

For E-rank and D-rank gate bosses: phase 1 has at most 6 moves, and each later phase adds at most 5.
A boss's hardest moves are held back until that boss has been beaten once. C rank and up are not
limited by this rule.

### How

`js/boss/framework.js` picks moves by range and cooldown from each act's table. Add one filter: a
move tagged `after: 1` is skipped until `save.kills[boss] >= 1`. Red versions ignore the filter.
`tutorialFight` (`js/boss/parts.js:17`) already marks the first Ashfang fight; this generalises it.

| Boss | Today, phase 1 | Proposed phase 1 | Moved to later phases | Held for the second kill onward |
|---|---|---|---|---|
| Ashfang (`js/boss/ashfang.js:64`) | 12 | snap, pounce, charge, lunge, call (5) | kick, stalk, blaze, rebound | chain, jaw, bars, pack (the four from v0.34.0) |
| Bell Warden (`js/boss/bell.js:124`) | about 20 (about 15 truly different) | 6: his three basic swings, one cast, one rush, the toll | the long/short combinations and the second cast and rush | qhours, slack, choir, line (the four from v0.35.0) |
| Matron Silk (`js/boss/matron.js:58`) | 13 | 6 | 4 to phase 2, 3 to phase 3 | her four from v0.36.0 |
| Vael (`js/boss/vael.js:83`) | 13 | 6 | 4 to phase 2, 3 to phase 3 | his four from v0.37.0 |

Exact move names for the Warden, Matron and Vael are chosen at build time from their tables; the
table above fixes the counts. Bosses whose curve is already fine and are not touched: Thole, the
serpent, Rourke, Eschar.

Things that follow from this:

- The Bestiary lists a move only after it has been seen, so held moves are not spoiled.
- The first time a held move appears, the boss's name card shows one line: "ASHFANG HAS NEW MOVES."
- Challenges that need a held move must not be completable-only-on-a-second-kill by surprise: check
  each of the 5 challenges per boss and reword or retarget any that depend on a held move.
- The first kennel run uses only kennel monsters: remove the strays from later gates (spiderling,
  imp, stormling) from the first run's room mixes (`js/data/data.js:137-150`).

### Also in this build: fewer rule exceptions in fights

- **Counter in one sentence:** "Heavy attack while the enemy shows blue." Today the tip lists four
  conditions (`js/ui/tutor.js:87`). Keep the from-in-front rule in the code if you want it, but
  widen it so it rarely decides the outcome, and say the skill exceptions (Veil, Oathless Draw,
  Grasp) on those skills only, marked with the same blue diamond.
- **WOUND UP and ENRAGED** are two "boss gets stronger" states that stack (`js/ui/status.js:45`,
  `js/boss/enrage.js`). Show one row: ENRAGED, with one number. WOUND UP's bonus folds into it.
- **HUD items that appear only when they matter:** Rhythm notches, Tempo ticks, the gear diamonds
  and the heavy-attack name line are hidden until the talent, item or pip that drives them exists.

### Check

Bot fights each early boss on a save with 0 kills and with 1 kill; assert the set of moves used in
phase 1 is within the allowed list for each. Run `tools/boss-ai-test.js` for all four.

---

## Build 7: Merge the pairs that do the same job

These are the first real reductions. Each is a choice. My recommendation is first in each.

### 7a. Omens and Red Gates: one "harder" screen

Today a beaten gate can show Normal/Red, six Omens and Start on floor 3 as separate controls.

- **A (recommended):** one HARDER panel on the gate card with two rows: RED (on/off, tries left) and
  OMENS (the six ticks), with one pay line that adds them up. Nothing is removed.
- B: leave as is.

### 7b. The Roll and FIGHT AGAIN: one place to replay bosses

- **A (recommended):** the Desk has one button, BOSSES, with FIGHT AGAIN (one boss) and THE ROLL
  (all in a row) as two modes of the same list. Titles and scarves are shown on the Hunter Card only.
- B: leave as is.

### 7c. Records in one place

Best time, best fight grade and challenges show on the gate card, Mastery, the Hunter Card and the
Bestiary. Keep the numbers on **Mastery** (the full record) and the **gate card** (best time and
grade only). The Hunter Card shows totals. The Bestiary shows what the thing is and its moves, not
records.

### 7d. Floor secrets: one idea, one tip

Lost parties, old wounds and the four finds (den, old root, Leak, Undertaker) are six untaught
things. Group them under one name, **FINDS**, with one first-time note ("Some floors hide a find.
Walk up and press F.") and one row each in the Help page once met. No mechanics change.

---

## Build 8: The cuts

Each of these removes something or changes numbers on old saves, so each needs your yes. Each lists
what an old save gets so nobody loses out.

### 8a. Stat bonuses from 8 places down to 5

Today: stat points, the Tempering "+2 all stats" node, gear, aspects, fight-grade bonus (+1/2/3% all
stats per boss), challenge points, the shadow ring, run memories.

- **Cut the fight-grade stat bonus.** The grade stays as a record and a title source. Old saves get
  the same power back as stat points, once (1 point per boss with S or better; tune at build time).
- **Cut the Tempering stat node.** Refund its talent points.
- Aspects are handled in 8b.
- Result: stat points, gear, shadows (one source, see 8b), the shadow ring, run memories. The Status
  tab can then show each stat as "base + gear + shadows" on one line.

### 8b. Aspects and bonds become one thing

Today each squad shadow gives an aspect (30 entries, a stat bonus) and the lead gives a bond (12
entries, a rule change). **YOUR PICK:**

- **A (recommended):** keep **bonds** as the only named thing. Every shadow in the squad gives a
  small flat bonus by its tier (one number per tier, shown on its row); only the lead's bond is a
  named effect. 30 aspect entries go away.
- B: keep both, but hide aspects until the first boss shadow leads, with one tip.

### 8c. Materials: 54 down to about 30

Today: Grave Salt, 9 gate basics, 11 keepsakes and 33 boss parts for about 38 items.

- **A (recommended):** one part per boss (13) in place of one per breakable part (33). Which part
  you broke still matters in the fight (link skills, staggers) but not in the chest. Recipes that
  asked for a specific part ask for that boss's part. Old saves: every old part converts 1 to 1 into
  its boss's part.
- B: keep 33, but the Forge shows a recipe's missing part as "from ASHFANG: break the jaw" so the
  list explains itself.
- Either way the chest groups by gate, with a count, and hides empty groups.

### 8d. Skill versions

Today the Throne's Skills tab has 26 sockets, two other versions per skill, and BOTH for 7 skills.

- **A (recommended):** keep the versions, but a skill's socket appears only after that skill has
  been used 30 times, one at a time, with a note ("REND has a second version."). Cut the BOTH
  option: one version per skill is active.
- B: cut versions to one alternative per skill.
- C: leave as is (build 3 already delays the tab).

### 8e. Vorn

51 moves and 16 tips of his own. **YOUR PICK:**

- **A (recommended):** the five raid moves (mirage, abyss, slice, wake, rush,
  `js/boss/demon-raid.js:341-342`) and one sword's worth of arsenal move to Red Vorn only. Normal
  Vorn drops to about 40 moves and about 10 tips.
- B: leave Vorn as the peak of C rank and only merge his tips.

### 8f. Near-duplicate moves

Merge without design change: the Archmage's hands1/hands2 and sigil1/sigil2, the Bell Warden's
cast/castS and rush/rushS (one move with a short and long form), and trim Hollow's 11 solo moves
(`js/boss/twins.js:20`) to the 7 that read differently.

### 8g. The changelog

81 entries and about 9,000 words in one scroll that opens by itself after every update
(`js/ui/news.js`, `js/ui/title.js`). Show the newest 3 with a SHOW OLDER button, and replace the
auto-open with a small NEW mark on WHAT'S NEW.

### 8h. Options

Add an ACCESSIBILITY page and move the settings that already exist into it (warning colours, soft
flashes, screen shake, holds). Add two new ones: TEXT SIZE (normal / large) and an ASSIST row
(damage taken 100% / 75% / 50%; wider dodge and counter windows on/off). Assist never changes
rewards; fight grades show a small mark when it was on.

---

## Build 9: Safety and checks

The two crashes in build 1 got through because the quick check never opens a menu on a fresh save.

Add to `tools/check.html`:

1. Fresh save: open every tab, station window and title entry; none may throw.
2. A save from the middle of the game's life (about v0.60: a job, talents, shadows) loads and every
   window opens. Keep that save as a fixture file.
3. Every Arise scene and its dice roll runs to the end.
4. Forge: craft one item of each slot. Dispatch: send and collect one party.
5. One pair skill, one raid mechanic pass and one fail (Archmage, Ronin).
6. Floors 2 and 3 of one dungeon.
7. The opening with a first frame of 0 ms and of 4 ms.
8. The word and length checks from builds 4 and 5; the phase-1 move lists from build 6.

Also:

- **Saves:** show a message when a save fails to write (today the error is swallowed,
  `js/data/data.js:338`). Keep one rolling backup of the last good save.
- **`?lab`:** make sure a lab fight can never write progress (`js/game.js:57`, `writeSave` has no
  lab guard).

---

## Build 10: Housekeeping (nothing the player sees)

| Item | Action | Size |
|---|---|---|
| Review films and shots in `tools/` (`tools/film/{pair,ver,bsk,lsk,gif}`, `tools/mage/shots`, `tools/masters`, the stray `tools/film$sk-*.png`) | Delete what you have already commented on (your delete-after-feedback rule). **I will list them and ask before deleting anything.** | about 2.8 GB off OneDrive |
| `.gitignore` | One pattern for shot and film output (`tools/**/shots*/`, `tools/film/*/`) in place of about 170 hand-listed lines. Today `tools/film/bsk`, `lsk`, `ver`, the Ronin shot folders and `tools/rider` are not ignored, so one `git add tools` would commit hundreds of MB | n/a |
| Unused code still shipped | Delete `js/render3d/` (not loaded anywhere), the Measure exam boss (`js/boss/exam.js:33-341`, its room art in `js/pixel/rooms.js`, guards in `js/player/gear.js`), Thole's unused "mirror" pair skill (`js/shadows/pair.js:1069-1148`) | about 1,800 lines |
| Boss code copied 13 times | Move `addStagger`, the counter block inside `takeHit`, and a default `onPerfectDodged` into `js/boss/framework.js`. Use them in the dragon rider first; convert an old boss only when it is next touched | n/a |
| Live build | Add a minify step to `tools/build-site.js` (about 8 MB of script today, unshrunk), guarded by `check.sh built` | roughly half the download |
| `.claude/launch.json` | 11 near-identical servers down to 2 | n/a |
| Old notes | Close or delete `docs/plan/NEXT-v0.22.0-todo.md` (7 stale items) | n/a |
| Unbounded sprite caches | Cap `glowCache`, `cssCache`, `fxToneCache` (`js/fx/fx.js`) and `artCache`, `toneCache` (`js/ui/pixui.js`) the way `textCache` already is | n/a |

---

## Order and size

| Build | What | Size | Needs your pick |
|---|---|---|---|
| 1 | New-player bugs | small | no |
| 2 | Show only what works | medium | no |
| 3 | Staged unlocks and Throne | medium | no |
| 4 | Calmer teaching, Help tab | medium | no |
| 5 | One name per thing | medium (many small edits) | room/window names |
| 6 | Early boss move order | medium | no |
| 7 | Merges | medium | 7a, 7b |
| 8 | Cuts | large; do 8a-8h as separate versions | all of them |
| 9 | Checks and save safety | small | no |
| 10 | Housekeeping | small | deleting review media |

Builds 1, 2 and 9 give the most for the least work. Build 9's checks 1 and 2 should be written
alongside build 1 so the rest of the plan is built with a net under it.

## How we will know it worked

On a fresh save, played to the first Ashfang kill:

- 3 System tabs and 3 stations at the start (today 7 and 7).
- 10 or fewer pausing tips, none closer than 25 seconds (today about 25, some back to back).
- Ashfang uses at most 5 different moves before 60% health (today 12).
- After the kill, the Throne shows 2 trees and 24 talents (today 8 tabs and about 100).
- No screen shows a row, tab or count for something not yet met.
- A friend who has never played (like cru) reaches the Bell Warden without asking what a word means.
  This is the real test; everything above is a stand-in for it.

## Not verified when this was written

- The fights themselves were read from the move tables, not played. Move counts for the Ronin
  General's second form, Eschar's first phase and Rourke are estimates.
- The New Game crash was reproduced in a test browser and follows from the code for any first frame
  shorter than 1/120 s; it has not been seen on a real 144 Hz screen.
- Exact item and material counts leave out the Archmage's gear.
- How B-rank gates sit in the gate picker (it has only E/D/C column headers) was not checked.

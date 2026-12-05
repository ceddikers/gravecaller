# Gravecaller · systems before the next boss

Written 2026-12-05. The user answered plan 09's open decisions and said: "i wanna work on all the other stuff first
before getting to the next boss as i want all the other systems working well." This file lists that other stuff and
suggests an order. **Nothing here is approved yet except build 1, which came straight from their answers.**

## What is already done

**Build 1 · v0.42.0 "First Gate"** (built 2026-12-05, from the user's answers, not pushed):
- **Three tries at a Red boss.** The third fall throws him out, and the haul held in the gate is lost. Falls on the
  floor still cost nothing. A toast tells him which try it is as he walks in, and the death screen shows how many are left.
- **Hazard rooms give a choice of memories**, more of them the harder the room: two on floor 1, three on floor 2, four
  on floor 3. A Red Gate's floor counts one harder. The old stat marks only appear when there's no memory left to give.
- **An opening.** On NEW GAME: his first gate, the Ashen Kennel. Three of his party don't get up, eyes wait in the dark,
  the System speaks for the first time, he holds the command key to get up, and he walks into the gate. Then home.
  Escape skips it. Checks are in `tools/v42-test.html`; pictures come from `tools/opening/shot.html`.

**Build 2 · v0.43.0 "Music"** (built 2026-12-05 after "Follow the plan's order", not pushed): music made in code, like
every other sound (`js/core/music.js`). A small sequencer with its own instruments (pad, bass, plucked string, bell,
bowed strings, horn, drums) plays a theme for each place: the title (also the bestiary), the opening, home (and the
yard), a gate's floors, a boss fight, a Red boss fight (faster, a half step lower, more drums), and a short rising
piece when a boss falls. Each gate has its own key, so its floors and boss match. Themes fade into each other.
Nothing plays during a boss's entrance or after a death. Checks and a listening page: `tools/music.html` (open it
and click a theme; `?check` renders each one offline: 14 ok, no clipping). **Not heard by me**: the user has to
judge how it sounds. The user will add their own music later: `12-own-music.md` is the plan for that. The sound-effects half of this build waits for the user to name the sounds that bother them.

**Build 3 · v0.44.0 "Finds"** (built 2026-12-05 after "Start build 3", not pushed), in `js/world/finds.js`. None of
these appear in a Red Gate. Each is decided from the run's seed, so closing the game doesn't change it.
- **Champion's den.** On about half of floors, one hall holds a single marked champion of the gate's strongest kind
  and nothing else. Beat it and the next fallen hunter offers three memories instead of two.
- **The old root.** In about one run in three, an emptied room on floor 1 or 2 holds a root that offers one of two
  great boons for the run: Deep Root (once a room, a killing blow leaves you at 1 health and you heal to half), Growth
  Rings (skills are free for 4 seconds after a perfect dodge), Thornwood (enemies that hit you take twice the damage
  back, capped; a boss can't die to it) and Bitter Sap (potions also refill mana and heal your shadows).
- **The Leak.** A floor dealt a leak find shows another gate whose boss you've beaten. Open it, clear two waves of
  that gate's own enemies (its strongest kind last), and it leaves one of that boss's keepsakes. No eels.
- **The wandering Undertaker.** In about one run in four he also stands in a hall on floor 1 or 3 with two boons, one
  free, that he isn't selling at his fire.
- **Lost parties for every gate.** Silk Hollow, the Hall, the Long Stair, the Garden and the Grove each have a party of
  four, a title, and a memory (Spool, Kept Vow, Relief, Falling Petals, Undertow). The Stair, the Garden and the Grove
  have old wounds now. Seven lanterns hang at Pell's registry.
- **A loading screen you can play with** (asked for 2026-12-05). Entering a gate, going down a floor, RUN AGAIN and
  resuming show a card with the gate's name, rank and floor. The floor is now painted a little each frame behind it
  (`bakeKennelSteps`, `FloorArt.buildSteps`, 12 ms a frame), so the page stays alive: a bar fills as each room is done,
  the gate's motes circle its portal and scatter from the mouse, and a click sends a ripple through them. Measured
  through Chrome's debugging port: 1.5 to 2 seconds a floor after the first (4.7 s the first time), every frame under
  about 50 ms (80 ms on the first). Before, it was 3 to 4 seconds of a frozen screen.
Checks: `tools/finds-test.html` (30 ok), `tools/gate-click.html`, `tools/load-time2.html` (run through Chrome's
debugging port for real times), `tools/loading-shot.html`.

**Build 4 · v0.45.0 "Omens"** (built 2026-12-05 after "Start build 4", not pushed), in `js/world/omens.js`. For a gate
whose boss is beaten, an OMENS button above ENTER GATE opens a window of six rules to pick any of. Each makes the run
harder and adds to its XP and Grave Salt; the picks stay with the settings for that gate.

| Omen | What it does | Pay |
|---|---|---|
| Thick Hides | Enemies on the floors have 60% more health | +30% |
| Heavy Hands | Enemies on the floors hit 50% harder | +30% |
| Crowded Halls | Every pack has three more enemies, and halls bring twice the waves | +30% |
| Marked Halls | Every hall has a marked enemy with two powers; it comes back once at 60% health | +35% |
| Alone | No fallen hunters and no Undertaker on the floors | +20% |
| Wrath | The boss has 50% more health | +35% |

All six is +115%. They never hide a warning, and don't apply in Red Gates, exams, the yard or FIGHT AGAIN. The loading
card and a toast at the start say which are on. Checks: `tools/omens-test.html` (23 ok).

The user asked for bigger effects (2026-12-05), and for marked enemies to get powers like PoE2's monster modifiers. The
powers (two at random) are SWIFT (attacks far more often), MENDING (heals when left alone), VOLATILE (burning ground where
it falls), RALLYING (enemies near it hit 30% harder) and PLATED (only heavy attacks hit it fully; light hits do 60%). Its
name, powers and RETURNS ONCE show above it. All six together pay +180%.

**Build 5 · v0.46.0 "Spare Parts"** (built 2026-12-05 after "continue building", not pushed). Most of "crafting, finished"
was already in: armour for Silk, Thole and Eschar (v0.26.0), Chiyo's items (v0.20.0), the serpent's (v0.27.0), and the
finisher looks. What this build adds:

- **Two charms**, so every gate has one of its own. **Tripline** (150 salt, 8 Raw Silk): a dash leaves a silk thread for
  3 s, and enemies that cross it are slowed by 40% for 2 s (bosses 20%). **Stair Lantern** (190 salt, 8 Lamp Glass):
  while mana is full, light and heavy attacks deal 20% more.
- **Trading spares** in the chest: a material no unmade item needs (known or not, so it never costs a later recipe) can
  be traded for salt: 4 for a gate material, 25 for a part, 60 for a keepsake.
- **Salt checked**: clearing one floor reaches or nears its floor cap (45% of the gate's run salt) in the kennel, chapel
  and hall, so a full run pays about the gate's 100 to 140. No change.

- **Rourke's charm** (the user: "his breaks can just be talent points or add a charm maybe? that uses them"). His hat
  and both guns all give **Spent Brass**, so any two breaks are enough (he can only be fought again while D-rank).
  **Dead Man's Draw** (170 salt, 4 Oath Rust, 2 Spent Brass): a perfect dodge draws a ghost's gun and shoots the
  nearest enemy within 420 units for 2.5 × attack and 6 Stagger, at most every 4 s. Breaks from earlier saves carry over.

Checks: `tools/craft-test.html` (26 ok). Pictures in `tools/craft-shots/`.

## The rest, in a suggested order

Each item is one build. The order puts what makes every run better first, and the biggest unknowns last.

| # | Build | What it is | Where it was planned |
|---|---|---|---|
| 2 | **Sound and music** | A real music track for home, gates, bosses and Red Gates (the slider is already there), and a pass over the synthesised effects. Can't be fully done in code alone: the user decides between generated music and tracks they bring | `09` section 12 |
| 3 | **The dungeon's later finds** | A champion's den (beat a lone champion and the next memory is a choice of three), the old root (one great boon in about one run in three), the Leak (another gate's enemies show through, and he gets one keepsake from that gate's boss), the Undertaker turning up on other floors, and the five remaining gates' lost parties | `06` steps 2 to 4, `09` part A |
| 4 | **Omens** | Optional changes to a gate whose boss is beaten, chosen before going in, for better pay | `06` section "more reasons to go back" |
| 5 | **Crafting, finished** | What is left of crafting from broken parts: armour sets for Silk, Thole and Eschar, Chiyo's items, the leftovers in `NEXT-v0.22.0-todo.md` (salt tuning, finisher looks) | `05` 5b, `NEXT-v0.22.0-todo.md` |
| 6 | ~~Job altars and masters~~ | **Scrapped by the user (2026-12-05):** "i dont want people to switch classes so easily, so we can scrap that." The job switch stays at the hub for 400 salt. The concept work is kept in `tools/masters/` and `13-job-masters.md` for reference only | `05` section 6 |
| 7 | **Daily quests, keys and the Penalty Zone** | Three small daily tasks, and a key that opens a short survival arena with heavy rewards | `02` section 9 |
| 8 | **Controller support** | A pad through the same action table the keys use, menus included | `09` Part G |
| 9 | **The endless tower** | Boss acts and floors stacked as a climb, for after the Roll | `04` "later" list |

Co-op stays off this list. It would change the loop, the bosses and the save, so it needs its own plan if it's wanted.

## Questions for the user

1. **The order.** Is this order right, or is something more urgent? (Anything they have noticed while playing comes first.)
2. **Music.** Generated tracks in code, or music they bring?
3. **Job masters.** Their ideas, or written by me and shown before they're built?
4. **Hazard rooms.** v0.42.0 reads "difficulty" as which floor the room is on. If they meant something else, such as a
   setting or the hazard type, it is a small change.

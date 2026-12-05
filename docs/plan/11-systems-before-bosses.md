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

## The rest, in a suggested order

Each item is one build. The order puts what makes every run better first, and the biggest unknowns last.

| # | Build | What it is | Where it was planned |
|---|---|---|---|
| 2 | **Sound and music** | A real music track for home, gates, bosses and Red Gates (the slider is already there), and a pass over the synthesised effects. Can't be fully done in code alone: the user decides between generated music and tracks they bring | `09` section 12 |
| 3 | **The dungeon's later finds** | A champion's den (beat a lone champion and the next memory is a choice of three), the old root (one great boon in about one run in three), the Leak (another gate's enemies show through, and he gets one keepsake from that gate's boss), the Undertaker turning up on other floors, and the five remaining gates' lost parties | `06` steps 2 to 4, `09` part A |
| 4 | **Omens** | Optional changes to a gate whose boss is beaten, chosen before going in, for better pay | `06` section "more reasons to go back" |
| 5 | **Crafting, finished** | What is left of crafting from broken parts: armour sets for Silk, Thole and Eschar, Chiyo's items, the leftovers in `NEXT-v0.22.0-todo.md` (salt tuning, finisher looks) | `05` 5b, `NEXT-v0.22.0-todo.md` |
| 6 | **Job altars and masters** | A Hall of Altars to try each job's moves, and a master to fight alone for each job. The masters are original fighters with their own moves and one staged moment, so they are close to bosses: **the user's ideas first** | `05` section 6 |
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

> **SCRAPPED (2026-12-05).** The user: "i dont think we need it cause i dont want people to switch classes so easily, so we can
> scrap that. i wanna finish c rank." Nothing here is to be built. Kept only as a record of the concept work.

# 13. Job masters and the Hall of Altars (plan 11, build 6)

**The user's decision (2026-12-05):** the masters are the two figures on the job pick screen (`art/jobs/mourn.png` and
`art/jobs/gloam.png`). They are their own characters with their own skeletons ("not the same model"), drawn in code like
every other boss, but based on those pictures. Everything else here is Claude's proposal and waits for the user's OK.

## 1. Who they are

### The Mourncaller's master (from `mourn.png`)
- **Look:** tall and thin, hood up, one cold violet eye showing under it. A heavy grey fur mantle over his shoulders with
  a row of small skulls along the clasp. Long black robes that end in tatters, armoured boots, a long scythe laid across
  his lap. Violet shadow flame rises round him.
- **Where:** a moonlit graveyard ruin. Iron fences, dead trees, broken chapel walls behind, and a black stone throne with
  skull armrests at the top of a few steps. Two shadow wolves with violet eyes lie beside the throne.
- **Skeleton:** his own, built for a tall robed body: long legs mostly hidden by the robe, a long reach for the scythe held in
  both hands, and a mantle that moves with his shoulders. Not the hunter's rig.
- **How he fights (outline):** he starts seated and fights through the dead: the two wolves, hands from the graves,
  shadows called up from the ground. He only stands once you reach him. On his feet he fights like a Mourncaller who has
  done it for a lifetime: wide scythe sweeps, a hook that drags you in, a slow heavy cut, and his dead fighting beside him.
  His whole move list gets written and shown before it's built, like every boss.

### The Gloamblade's master (from `gloam.png`)
- **Look:** young and lean, spiky black hair over his eyes. A black coat with a high collar and long split tails, belts across
  the chest, dark plate on the chest and right arm. His left arm is the shadow's: dark, clawed and burning with violet
  flame. A long, thin, straight sword held low in his right hand, its point near the floor.
- **Where:** a stone corridor in torchlight. Pillars, an arch at the far end, iron torches on the walls, and violet shadow
  smoke along the floor.
- **Skeleton:** his own, lean and long-legged, with coat-tails that follow him and a left arm that can stretch and grab.
- **How he fights (outline):** a fast duellist. Long, quick sword combos; the shadow arm grabbing and clawing from further
  than his sword reaches; dashes that leave flame behind; and he punishes greed the way the Gloamblade does. Full move
  list shown before it's built.

Both get a **range tag and a greed answer for every move**, and **BLUE_NOW counters**, like every gate boss. Each has one
staged moment, kept out of this file.

## 2. The Hall of Altars

- A **real room built into the home** (a recess off the main hall with its own walls and light, per the user's rule on
  integrated rooms), not props on a floor patch. It opens once the hunter is C-rank and can choose a path.
- **Two altars**, one for each job. At an altar you can **try that job's moves** on a training dummy without switching
  paths (useful before paying 400 salt to change).
- **Each altar has three deeds** for its job, done during normal gate runs. They test how you play that job, never kill counts:
  - *Mourncaller:* raise five shadows from ordinary enemies, have three shadows out at once in a boss fight, and beat a
    boss while a shadow of yours lands the last hit.
  - *Gloamblade:* land 30 back hits, do 10 perfect dodges, and land 6 counters on blue moves.
- When all three are done, that altar's master can be fought from it. **You fight with your current job**, alone (no
  shadows for the Gloamblade's master; the Mourncaller's master lets you bring them). Losing costs nothing.

## 3. What beating one gives

- **First master beaten:** 2 talent points. **The second:** 1 stat point. (As in the old plan, so collecting both isn't
  required.)
- A **title** for each, for the STATUS screen.
- The master can be fought again from the altar afterwards (like FIGHT AGAIN).
- Open: whether a beaten master can also be **raised as a shadow** (Arise), like the bosses.

## 4. Order

1. Concept sheet for each master: all 8 facings, idle and walk, compared side by side with the splash picture.
2. The move list for the first master, shown to the user.
3. Build that master, arena and fight; then the second.
4. The Hall of Altars, the dummy, the deeds and rewards.

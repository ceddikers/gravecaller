# 09 · Run rewards, Red Gates, a home, working shadows, the yard and a real options menu

**Status (2026-12-04): build 1 (Part A, run rewards) is live as v0.28.1. Build 2 (Part B, Red Gates) is built as v0.29.0 and
build 3 (Part G, options and rebinding) as v0.30.0; both were pushed live together (c7365f6, 2026-12-04) and haven't been played yet.
Build 4 (the home) is built as v0.31.0 "Coming Home" from the approved sketch and people, with a room for each person, and
build 5 (Part F, shadows and Dispatch) as v0.32.0 "The Low Gate", and build 6 (Parts E and C 4.2, the yard and FIGHT AGAIN)
as v0.33.0 "The Yard" (2026-12-04); those three were pushed with 88d393d and haven't been played. Decision 1 (packs) was built the suggested way,
as several bodies on one line. Build 7's first half (Red Matron Silk and Red Vael) is built as v0.38.0 "More Red" (2026-12-04,
pushed with v0.37.0 as 4a06b59); Red Thole was written unseen after the user chose that for decision 3, and built as v0.40.0 (2026-12-04, not pushed). Build 8 (the Roll, titles, scarf colours, two lost
parties and the Old Wound) is built as v0.39.0 "The Roll" (2026-12-04, pushed).** What was built, and where it differs from the plan, is in `04-build-order.md` under
"As built (v0.28.0)" to "(v0.33.0)". Written after the user asked what the game was missing next to
Sephiria, Hades, Monster Hunter, The Unliving and the official Solo Leveling game, then answered the list point by point
and said "develop a complete plan for this".

Read `00-README.md` first. Its rules apply here, and so do the pace rules in `04-build-order.md`: one build, one
playable version, then the user plays it. **Never push without a go-ahead.**

## 0. What the user said (2026-12-03)

| # | Their words | Part of this file |
|---|---|---|
| 1 | Memories and boons: "Yeah I wanna get started on those. Red gates too." | A and B |
| 2 | "I'd like to get that built too. A nice, home hub area where there's a main portal that leads to the portal picker basically." | D |
| 3 | Something after the last boss (Red Gates, a boss rush): "yeah i wanna get on that" | B and C |
| 4 | Shadows sent to gather: "i like that, the rank of the shadow can determine how much you get back. I don't wanna keep tons and tons of the same shadows, so instead of getting new versions of the same lower ranks, i want repeat arises of it to level it up instead/give it exp." | F |
| 5 | Training yard: "sounds good, can be in the main hub" | E |
| 6 | "key rebinding 100% make an actual menu with volume sliders for music, sfx, etc. and anything else needed to be toggled, make it polished" | G |

**Those lines are the user's decisions. Everything else in this file is a suggestion** until they say otherwise: names,
numbers, layouts, who the people at home are and what they say. Section 11 lists the choices that matter most.

They didn't answer the seventh point (a sound pass, and a "copy my run stats" button), so neither is planned here.

---

## 1. The short version

| Part | What it is | Size |
|---|---|---|
| **A · Run rewards** | Fallen hunters who leave a **memory** (one of two), a **grave light** on each floor, the **Undertaker** selling one of three boons at floor 2's fire, and finds in the side rooms. The run is saved between floors | L |
| **B · Red Gates** | A cleared gate reopened one rank up: one sealed floor, then its boss with new moves. The only way to a **Marshal** shadow | L, twice |
| **C · The Roll** | Fight any beaten boss again with no road, and a run of all of them back to back, with best times | M |
| **D · Home** | A place he walks around. The main gate opens the gate picker. A forge, a seat for the Throne, four people who have something new to say when he comes back | L |
| **E · The yard** | A training ring at home: a post that swings, flashes blue and has parts to aim at, a slate that lists his moves, and optional drills | M |
| **F · Shadows** | One of each type, repeat arises become XP, and shadows he leaves behind go into cleared gates for salt and materials | M |
| **G · Options** | A full menu: every key rebindable, six volume sliders, display, game and save pages, and a pause menu | M |

**Build order (a suggestion, one build at a time):** A, B (first two bosses), G, D, F, E, B (the rest), C. Section 9 has
each build with its checklist. A and B come first because the user named them first. G comes before the home because
it changes how every key is read, and the home adds new keys and prompts.

---

## 2. Part A · Run rewards

`06-dungeons.md` section 6 holds the approved design ("they all look good", 2026-12-02). This part turns it into a build
and fills its "still to design" list. Where the two disagree, this file is newer.

### 2.1 Today (checked in the code)

- The generator already makes a **memory** place and a **find** place on every floor, both off the straight way to the
  portal, and hides a **light** on each floor (`js/world/dungeon-gen.js`). The floor code gives the two places a pack of
  enemies and nothing else, and never reads the light (`js/world/floor.js`). **So the maps are ready, and the things in
  them are what's missing.**
- A run's state is `G.run`. It is **never saved**: reloading the page loses the run.
- **TRY AGAIN at a boss starts a fresh `G.run`**, so anything gathered on the floors is gone on the second try.
- The only run-long effects are the five hazard-room boons: +8% damage, +10% health, +6% attack speed, +10% skill
  damage, +5% crit. One is picked at random and they repeat. They're applied at the end of `Player.recalc()`, and their
  HUD line isn't drawn in the boss room.
- Potions have no hook for gear or bonds. Dashes, light and heavy hits, finishers, perfect dodges, hits taken and
  skills all do (`gearHit`, `landFinisher`, `dashPast`, `gearDodge`, `gearGuard`, `gearSkill`, `tickGear`).

### 2.2 What gets built

**The run is kept.**
- `G.save.run` is written when a floor starts and at the boss's door: gate, seed, floor, health, mana, potions,
  memories, boons, lights, what's been paid, and whether it's a Red run. It's cleared when he comes home.
- If the game is closed mid-run, the title's CONTINUE asks: RESUME THE RUN or GO HOME. Resuming starts the saved floor
  from its way in. Nothing already paid is paid twice.
- **TRY AGAIN keeps the run's memories, boons and lights.** He comes back with full health and three potions, as now.

**Fallen hunters and memories.**
- A dead hunter sits against the wall of the memory place, under a soft blue light that shows from the passage. The
  pack in that room has to die first. Interact, and two memories rise from them as two small scenes he can tell apart
  at a glance, each with a name and one line. He takes one.
- A memory lasts until he comes home, boss fight included. A full run gives three. A run started on floor 3 gives one.
- **The rules** (from `06-dungeons.md`): a memory changes how something works and never only adds a percentage. It never
  copies a talent, a skill version, an item or a bond. It never hides a boss's warning. Bosses are balanced without
  memories, and memories don't change Dominance.
- **Dealing.** One he hasn't taken before comes first. He is never offered one that needs a skill he hasn't equipped, or
  one he already holds. The two on offer always use different triggers.
- **On screen:** small icons under the anchor marks, on floors **and in the boss fight**, with a tooltip each. The
  status screen lists them with exact numbers.
- **Code.** `js/data/memories.js` (the numbers and words, which tooltips also read) and `js/player/memories.js` (what
  each does, called from the same places as the gear hooks, plus a new `runPotion` in `usePotion`).

**Twelve memories to start from.** Names and numbers are suggestions. **Before building, check each against
`js/data/talents.js`, `js/data/gear.js` and `js/shadows/bond.js`, and replace any that repeats one of them.** Eight are
in the pool from the start. The rest come from lost parties (below).

| Memory | What it does | Trigger |
|---|---|---|
| **Kindling** | His dash leaves a trail of black flame for 2 s | Dash |
| **Old Grip** | Every third light attack in a chain also throws a knife of shadow at the nearest enemy | Light attack |
| **First Blood** | The first heavy attack of each fight sends a wave of shadow along the floor | Heavy attack |
| **Shared Breath** | The first potion in each fight also heals his shadows and re-forms one that has fallen | Potion |
| **Long Shadow** | His lead copies his heavy finisher a moment later, at half strength | Finisher, lead |
| **Last Word** | A shadow that falls bursts where it stood | Shadow falls |
| **Opened Door** | When he fills an enemy's stagger bar, every shadow he has out strikes it at once | Stagger |
| **Borrowed Time** | A counter also stops every small enemy near him for 1.5 s | Counter |
| **Splinters** | A part he breaks flies off and hits whatever is behind it like a heavy attack | Part break |
| **Twin Signature** | Calling one shadow's signature sets off the nearest other shadow's too, at half strength | Signature |
| **Standing Orders** | Gravecall raises half as many, and they stay until they fall | Gravecall (only if equipped) |
| **Ash Cloak** | Being hit throws a ring of ash that pushes small enemies back, at most every 8 s | Hit taken |

**Grave lights.** One pale flame on each floor, where the generator already hides it. Its glow and a low hum carry about
1,100 units. Touching it lights it. Three marks by the floor number show them. **All three in one run:** +10 to that
boss's Arise chance, shown on the Arise screen as its own line. If he already has that shadow, its keepsake is certain
this kill instead. Runs started on floor 3 can't do it.

**The fire shows the floor.** Lighting a quiet fire marks this floor's memory place, find and light on his map.

**The Undertaker** (the user's merchant). He sits at the fire on floor 2. Three boons are laid out. **One is free. A
second costs 80 salt.** He needs his own sprite and a look the user approves first (a sketch page, as with the bosses).
A boon changes a rule of the run, where a memory changes one of his attacks. Ten to start from:

| Boon | For the rest of the run |
|---|---|
| **Spare Flask** | One more potion now, and he can carry one more |
| **Lantern Oil** | Each floor's memory place, find and light are on his map as he arrives |
| **Banked Coals** | Each quiet fire can be rested at twice |
| **Restless Dead** | Flames stay until he leaves the floor |
| **Grave Tithe** | Every pack he clears leaves 6 salt. Packs don't come back, so it can't be farmed |
| **Black Banner** | Fallen shadows re-form by themselves after 20 s, at no mana cost |
| **Pall** | Once a floor, he rises where he fell instead of at the fire |
| **Second Candle** | At the next fallen hunter he takes both memories |
| **Paid Toll** | Anchors he doesn't need pay as much as ones he does |
| **Heavy Coffin** | One more Command for this run. Never free: it is always the 80-salt one |

**Finds** (the generator already deals them: `dead`, `wound`, `vault`, `leak`, and `hunter` on floor 1 or 2):

| Find | Build | What it is |
|---|---|---|
| **Sealed Vault** | First | A sealed door he breaks open. Salt inside (a fifth of the gate's run budget, outside the budget), and whatever was sealed in with it |
| **Borrowed Dead** | First | A strong enemy's flame over its body. Raised, it fights for him until he comes home, at no Command cost, and isn't kept |
| **Old Wound** | With the lost parties | Something the boss left behind. Breaking it means one of the boss's parts starts the fight cracked |
| **The Lost Hunter** | With the lost parties | See below |
| **Leak** | Later | Another gate showing through |

Until a find is built, the generator deals one of the others in its place.

**Lost parties.** Each gate holds a party of four hunters who never came out. A full run finds one he hasn't found yet.
- Each has a name and one line. At home, the party's four lanterns hang by the registrar, and one lights for each he
  finds (Part D).
- **Two found:** that party's own memory joins the pool. **All four:** a title (Part C), and the recipe for a charm
  from that gate's boss if the gate has no charm yet. Check `GEAR` in `js/data/gear.js` for which gates those are.
- Seven gates is 28 hunters and seven memories. Build two gates' parties first and add the rest a gate at a time.

**The five hazard-room boons** stay as they are for now. They break the "never only a percentage" rule, and their name
now clashes with the Undertaker's boons. Suggestion: call them **marks** on screen (MARK OF MIGHT and so on), and ask
the user whether hazard rooms should give a choice of two memories instead (section 11).

### 2.3 Checks

- Every memory, alone and in pairs, in the kennel and against Ashfang: no errors, and each does what its tooltip says.
- 200 dealt runs: no memory offered twice in a run, none offered without its skill, unseen ones first.
- Bots with three memories and two boons against every gate boss: wins and times next to the same bots with none. A
  full set should be worth about as much as one good item, not more. Retune any memory that moves wins by itself.
- Close the page on each floor and at the boss's door, then resume. TRY AGAIN at a boss with memories held.
- `node tools/dungeons/test.js 60` still passes for every gate.

---

## 3. Part B · Red Gates

The rule has been in the plan from the start (`00-README.md`, `02-combat-and-skills.md` section 9, and
`SPOILERS-red-gates.md`): **a cleared gate reopened one rank higher. The way out seals. The boss keeps every move and
gains new ones.** Nothing is built. **What each boss gains stays in the spoilers file. Don't describe it to the user.**

### 3.1 Today (checked in the code)

- No flag for a harder version exists anywhere. Each boss reads its numbers and its act lists straight from one shared
  table (`ASH.hp`, `ASH.acts`), so a Red boss needs a way to get its own copy.
- There are four grades in the code: Common, Elite, Knight, Commander. **Marshal isn't there.** Twelve bonds and a few
  talents hold one value for each grade and would need a fifth.
- Ranks today: E, D (after Rourke) and C (after Eschar). There is no B-rank exam yet.

### 3.2 Rules

- **Opening.** A gate's Red version opens when its boss is beaten and his rank is at least one above the gate's.

  | Red Gate | Opens at | Available now |
  |---|---|---|
  | Ashen Kennel (E) | D-rank | Yes |
  | Drowned Chapel, Silk Hollow, Hall of Broken Oaths, The Long Stair (D) | C-rank | Yes |
  | The Unswept Garden, The Drowned Grove (C) | B-rank | Not until there is a B-rank exam |

  The exams (Rourke, Eschar) have no Red version. They already scale to the hunter.
- **Choosing it.** In the gate picker, a gate with a Red version has a second, red tab on its card. The main gate at
  home burns red while it's chosen.
- **One floor, not three.** A Red run is the gate's own third-floor map, then the boss. That keeps it short enough to
  fight a Red boss many times. START ON FLOOR 3 doesn't apply.
- **Sealed.** What he gathers inside is held until the boss dies. Leaving gives it up. Dying on the floor and TRY AGAIN
  at the boss work as usual and cost nothing. *A suggestion: section 11 has the harsher choice.*
- **The floor.** Its enemies use the next rank's numbers (take them from the next rank's weakest gate, and check with
  the run bot). Every hall has one marked enemy. Every anchor has to break, not two of three. It has one fallen hunter
  and its fire. No Undertaker and no grave lights.
- **The boss.** About 35% more health and 20% more damage, and the added moves. Warnings are never hidden or shortened.
  The ways to add difficulty, best first: a stored or replayed version of a move he knows; two known moves at once; a
  new move that uses a part of the arena the normal fight leaves alone; something that lasts when a check is failed.
- **It has to look different before it moves.** Each Red boss gets one clear change he can see as it walks in (a
  second colour in its glow, a scar, a broken chain), using the art it has. The floor's light shifts toward red-black.
- **Pay.** One and a half times the XP of the gate's third floor and of the boss, and one and a half times the salt.
  The keepsake and part rules don't change. Each Red boss has **one more feat**, its own, and a title with it.
- **Marshal.** The fifth grade: 90 Dominance on the Red version, 2.8 times the stats, a crown of black flame. Give every
  bond and grade-linked talent a fifth value. A Marshal carries the most in Dispatch (Part F).
- **Arise.** If he doesn't have the shadow yet, a Red kill rolls as a normal one does.

### 3.3 How to build the variant

- `G.run.red` says the run is Red. A helper in `js/boss/framework.js` (`variant(table, red)`) returns a **copy** of a
  boss's table with health and `might` scaled and each act's extra sets added. Each boss's constructor and getters read
  the copy, never the shared table. Normal fights must come out exactly as before: compare seeded bot fights line for
  line with the build before.
- Each boss file gains a `red` block: the extra moves, which acts they join, and their `RANGES` entries. Each new move
  is introduced alone the first time, like every other move.
- `?lab=ashfang&red` starts the Red fight in the lab, with a button for each new move. `tools/duel.html` takes `&red`.
- Records go beside the normal ones: `bosses[type].red = { clears, best }`.
- The timeline lint and the "every hit lands inside a warning" check run on the Red version too.

### 3.4 Which bosses, and when

1. **First Red build:** the rules, the variant, Marshal, **Ashfang** and **the Bell Warden**. Their additions have been
   in the spoilers file since 2026-11-28. Both have gained moves since then, so read the note added to that file first.
2. **Second Red build:** **Matron Silk** and **Vael**, then **Thole**.
3. **Later:** Chiyo and the Living Sheath, once there is a B-rank exam.

**Thole, Chiyo and the Living Sheath have no Red additions written.** They are the user's own bosses. Ask before
designing theirs: the user can give ideas, or leave it to the builder to write them into the spoilers file unseen.

### 3.5 Checks

- Normal fights unchanged, as above.
- Bot wins on Red, out of 10, strong bot and good bot, at the level a C-rank hunter has. Target: the strong bot wins
  about half, like Chiyo today.
- Every new move from 18 standing places, as the v0.15.3 rules do.
- A Red clear by hand before it's called done. Bots can't judge whether the additions read.

---

## 4. Part C · The Roll: fighting bosses again

### 4.1 Today

A gate boss can only be fought by running its gate (or floor 3 of it). Best times are saved for each boss
(`bosses[type].best`) and shown only in the Mastery tab. The boss lab opens only from the address bar. The two exams
can be retaken from the hub.

### 4.2 Fight again

- At the registrar's desk at home (Part D), or from the Mastery tab until then: **any boss he has beaten**, Normal or
  Red, with no road.
- His real build and squad, three potions, no memories or boons.
- **It pays nothing:** no XP, salt, materials, feats, Arise or grades. Those stay in the gates. It keeps a best time,
  and a best Dominance for that boss.
- **FROM ACT II / III** for acts he has reached, to practise the part he dies in. A fight started partway keeps no time.
- A boss whose scenes he has seen plays them short, as the CUTSCENES option says.

### 4.3 The Roll

- **Every gate boss he has beaten, in order, one after another.** Opens once he has beaten four.
- One life. Health carries from fight to fight. Three potions to start, and one more after each kill. Shadows re-form
  between fights. No memories or boons.
- A short walk between arenas, long enough to breathe.
- **Kept:** how far he got, the whole time, and each boss's split, with the best of each beside it.
- **Finishing it the first time** gives a title and a new colour for his scarf (the scarf is the one thing every
  outfit keeps, so it shows whatever he wears). A **Red Roll** opens when every Red boss he can reach is beaten, with
  its own title and colour.
- Nothing else is paid, so it never becomes the best way to gather anything.

### 4.4 Titles

The plan has always had them (`02-combat-and-skills.md` section 9). Start small: a title is a line under his name at
home, on the title screen and on the status screen. He picks one. Sources: all five feats of a boss, a boss's Red feat,
a whole lost party, all the drills, the Roll and the Red Roll. Whether a title also does something is a later choice.

---

## 5. Part D · Home

The user: "A nice, home hub area where there's a main portal that leads to the portal picker basically."

### 5.1 Today (checked in the code)

- The hub is one 1,400 by 1,300 kennel room. **The hunter can't walk in it:** he stands and turns toward the mouse,
  with his deployed shadows on fixed spots. A window on the right holds seven tabs.
- The gate is picked with two arrows that step through all seven gates one at a time, and ENTER GATE.
- Escape at the hub goes straight to the title.
- Nobody is there. No line of dialogue exists anywhere in the game.

### 5.2 The place

A hunters' gatehouse built round the first gate that ever opened. About 2,400 by 1,500, so a little over a screen
across, in one painted room (the same room painter as the gates, with its own colours and props). **Its name, its look
and everyone in it are suggestions. Show the user a lit sketch of the room with the people standing in it, and get a
yes, before building any of it** (they have approved every boss's look that way).

| Place | Where | What it does |
|---|---|---|
| **The main gate** | Back wall, middle | Walk up and interact: the **gate picker** opens. He walks out of it when he comes home |
| **The Low Gate** | Beside it, small and dark | Dispatch (Part F). Shadows he hasn't deployed stand about near it, six bodies at most |
| **The forge** | Left | The smith. Opens the Forge |
| **The seat** | A dark alcove on the right | He sits, and the Throne opens. It stays cold and dark until his first Ashfang kill |
| **The desk** | Front right | The registrar: exams, the Roll, fight again, Mastery, titles. The lost parties' lanterns hang above it |
| **The yard** | Front left, a sunken ring | Part E |

- **He comes in two seconds' run from the main gate**, so going straight back out is quick. RUN AGAIN on the results
  screen still skips home altogether.
- **The System window opens anywhere at home** (C, as in a run) with every tab it has today. Each place opens the same
  window at its own tab. So walking is never required for anything except going through a gate.
- His squad follows him about and settles when he stops.
- He doesn't attack outside the yard. His weapon stays away, and the same key interacts.
- Escape opens the pause menu (Part G), not the title.

### 5.3 The gate picker

A full-screen window drawn in the game's pixel style, with every gate at once, grouped by rank.

- **Each gate's card:** name, rank, suggested level, and its boss as a dark outline until he has beaten it. Then small
  marks: boss beaten, its shadow and grade, feats out of five, lost hunters found out of four, best time.
- **A diamond** on a gate that drops something he still needs for an item he could make.
- **Exams** appear in the same list at the place they fall in the order (THE HOLLOW STREET, THE LAST FIELD), so
  the next thing to do is always in one place.
- **A red tab** on a card with a Red version (Part B).
- START ON FLOOR 3 is a tick box on the card, as now.
- A locked gate says what opens it.
- The main gate's glow follows the gate he has picked (it already does this).

### 5.4 The people

Four to start with. Each is an original design with a sprite, an idle with a small story in it, and a talking pose.
They stand in one place, so each needs only the front and three-quarter views. **Read
`Documents\sprite-library\GUIDE.md` before drawing any of them, and get the first one approved before making the rest.**
The names are placeholders for the user to change.

| Who | Where | What they're for |
|---|---|---|
| **Dagny**, the smith | The forge | Says what she could make from what he's carrying, and has an opinion about every boss part he brings |
| **Pell**, the registrar | The desk | Keeps the roll of every hunter who went through the gate. Reads out his rank. Keeps the lost parties' lanterns |
| **Brannoch**, the yard master | The yard | An old hunter who doesn't go in any more. Runs the drills |
| **Quill**, another hunter | Comes and goes | Started at E-rank when he did. Sometimes there, sometimes in a gate of her own. The one who measures herself against him |

The Undertaker stays inside the gates.

### 5.5 How talk works

- **One new thing each time he comes home.** A person with something new turns to face him and lifts a hand as he
  walks in. No marker floats over anyone.
- Interact to talk: two to four short lines in a pixel text box by the speaker, with their name. The camera eases in a
  little. The text types out with a soft blip in that person's own pitch. The interact key skips ahead.
- **Lines are picked, not scripted.** Each line has a speaker, a condition and a weight (`js/data/talk.js`). The game
  says the heaviest line he hasn't heard whose condition is true, and saves that he has heard it (`said`). When nothing
  is new, a person has a few idle lines that rotate.
- **Conditions to write lines for:** his first time home; coming back from dying to each boss; each boss's first
  kill; a boss that wouldn't rise (without saying what he saw); a boss's shadow standing in the room for the first time;
  each rank; a job chosen; wearing something made from a boss; a lost hunter found, and a whole party; a first Red
  clear; a Roll record; all the drills done.
- **About 25 lines a person for the first build**, a hundred in all. More come with each new boss: every new boss
  needs a kill line and a shadow line from at least two people.
- **What the story is.** The plan gives the premise (the weakest hunter, a System nobody else can see, the one power to
  raise what he kills) and the last boss, and nothing between. This part doesn't write that story. It gives it somewhere
  to be told: people who notice his rank, his shadows and his losses. **Send the user ten sample lines, two or three
  from each person, and settle the tone before writing the rest.**
- **What appears at home after each boss** stays undescribed, as the spoilers file already says.

**The sketch and ten sample lines (sent 2026-12-04, waiting for the user's answer).** The lit sketch is
`tools/home/sketch.html` (pictures in `tools/home/shots/`, not shipped): the main gate in the middle of the back wall with
a ring set in the floor before it, the Low Gate to its right with three shadows standing about, the forge and its chimney
on the left, the seat cold in a dark alcove on the right, the hunters' long table, the desk with its beam of dark lanterns
front right, and the sunken yard front left. Sconces on the pillars and braziers on the floor; moonlight on the yard. The
four people in it are rough figures. **The user's answer (2026-12-04): "these all look so low quality, id like them to have
their own 8 direction sprites ... and be in the same design as the player."** So every person is now built exactly as the
hunter is: a look on his rig and renderer (`js/pixel/people.js`, not loaded by the game yet), with hand-made head maps
(hair as a shape that `hairify` shades into strands) and torso maps in five views mirrored to eight, his leg maps in their
colours, and their arms and what they carry drawn in code. Quill came first (`tools/home/shots/quill-4.png`); the user then
asked for each to be **unique** (their own build, silhouette and stance) and sent a reference sheet for each of the four
(prompts in `home-people-prompts.md`). All four are now drawn from those (2026-12-04): each has their own leg length and
width on the rig's own knees and ankles, their own body and head drawn by material in five views (`paintShape` lights
each material from the upper left with a texture: strands, fur, mail, folds, a braid), their own arms and stance (Quill
arms folded, Brannoch on his staff, Pell holding a roll, Dagny's hammer on her shoulder) and props in code. Pictures:
`tools/home/shots/people-four-1.png` (standing) and `people-four-run-1.png` (running). Not yet in the game; waiting for
the user's approval. Known limit: the three mirrored facings swap one-sided details (Quill's cape and streak). The user
then asked for more detail ("you can tell where the body parts are"), compared a hand-toned front with these, and chose
it ("detailed is better but the old man doesnt need the smile"). Every view of all four is now toned by hand pixel by
pixel like the hunter (`QUILL_HAND` etc. in people.js, looks `npc:quill+`), arms and hands drawn in when standing and
swung in code when running; pictures `tools/home/shots/hand-stand-2.png` and `hand-run-2.png`. The ten lines, to settle
the tone:

| Who | When | Line |
|---|---|---|
| Dagny | First time home | "You're the one who came back from the Kennel alone? Put whatever you dragged out on the bench. I'll tell you if it's worth the coal." |
| Dagny | Carrying a part of Ashfang's | "That's a fang off the alpha. Don't sell it. Bring me two more like it and I'll make you something that bites back." |
| Dagny | Wearing something she made | "It sits right on you. Took me three nights. Don't scratch it on the first day." |
| Pell | First time home | "Name? ... It's already on the roll. E-rank. The lowest line on the page, but it's on the page." |
| Pell | A new rank | "D-rank. I moved your name up a line this morning. You'd be surprised how few names move." |
| Pell | A boss's shadow in the room for the first time | "That thing by the Low Gate. I'm not going to write down what it is. I'm going to write down that it's yours." |
| Brannoch | Back from dying to a boss | "You went in fast and came out faster. Sit a minute. The gate will still be there when your hands stop shaking." |
| Brannoch | Nothing new (an idle line) | "I went through that gate forty-one times. The forty-second I watched from here. Somebody has to." |
| Quill | First time home | "Same week, same rank, same terrible gate. I got out with a cut on my arm. What did you get?" |
| Quill | After Ashfang's first kill | "You brought the alpha back with you. ...I'm not jealous. I'm going back in tonight, that's all." |

### 5.6 Code

- `G.state` stays `'hub'`. `Hub.update` reads the real controls with attacks switched off, uses the room's blocks for
  walls and props, and lets the camera follow.
- New: `js/world/home.js` (the room, its places and what each opens), `js/data/talk.js`, `js/ui/talk.js` (the text
  box), `js/ui/gates.js` (the picker), and a sprite file for each person.
- The seven tab panels don't change.

---

## 6. Part E · The yard

The user: "sounds good, can be in the main hub".

### 6.1 Today

There is nowhere to practise. The boss lab opens only from the address bar. The Bestiary's trials (two or three waves of
any monster) open only from the title, and use a borrowed level 9 build instead of his own.

### 6.2 The ring

- A sunken ring at home. **Stepping in draws his weapon** and his squad comes with him. Stepping out puts it away and
  heals him.
- Nothing is earned or saved there: no XP, salt, flames or feats. He can't die in it (his health stops at 1).
- A slate by the ring resets cooldowns, mana, pips and Authority at a touch.

### 6.3 The post

A training post in the middle: a thick stake bound in chain, with a dented helm on top and one iron arm. It gets its
own small skeleton (the user's rule: no borrowed rigs).

- **Health that refills, and numbers that stay up a little longer.** The slate shows damage a second, Stagger a second,
  and the best of each since he stepped in.
- **Three parts to aim at** (helm, arm, base), marked with gold corners like a boss's, and a **stagger bar**.
- **What it does** is set at the slate:

  | Setting | What happens | What it teaches |
  |---|---|---|
  | Still | Nothing | Chains, finishers, damage |
  | Swing | A slow marked swing every three seconds | The perfect dodge. The slate counts them in a row |
  | Blue | The same swing with the blue flash | Counters, and which of his moves can counter |
  | Floor | Circles, cones, lanes and rings at a boss's timing | Reading shapes |
  | Grab | The hooked red grab | Breaking out |
  | Crowd | Twelve small enemies that keep coming | Sweeps and Gravecall |

- **Any monster he has killed** can be called into the ring, two or three waves, with his own build. This is the
  Bestiary's trial moved home. The Bestiary keeps its viewer.

### 6.4 The move slate

A board by the ring that lists what he can do right now: his weapon's light chain and each heavy finisher, his four
skills, his job's moves, dash and counter. Every key shown is read from his bindings (Part G). Picking a line plays
that move on a small hunter on the slate, using the showcase's clips. The words-in-fights rule doesn't apply at home.

### 6.5 Drills

Optional, from Brannoch. Each is a short task shown on the slate, done in the ring. Each pays 20 salt, once.

| Drill | Task |
|---|---|
| The Chain | Land each of his weapon's heavy finishers |
| The Step | Five perfect dodges in a row |
| The Answer | Three counters |
| The Aim | Break one of the post's parts |
| The Break | Fill its stagger bar in 20 seconds |
| The Word | Call a signature, and raise six with Gravecall |

All six give a title and a line from Brannoch. He mentions the yard once, after the hunter's first death. Nothing ever
sends the player there.

---

## 7. Part F · Shadows: one of each, and work for the ones at home

### 7.1 Today (checked in the code)

- A saved shadow is `{ type, grade, deployed, level, xp }` with no id. Raising a small enemy always adds a **new** Common,
  level 1 entry (`raiseSoul` in `js/game.js`). The roster holds up to `max` of each type (`SHADOW_DEFS` in
  `js/data/data.js`): 4 Fanglings, 6 Spiderlings, 4 Slag Imps, 3 Thralls, 3 Stormlings, 2 of most others, 1 of each
  champion and boss. A flame of a type he's full of never drops.
- Bosses are already one entry each. Killing one he owns again only raises its grade, and only if that fight's
  Dominance was higher (`settleArise` in `js/boss/arise.js`).
- Every shadow gets the XP the hunter gets (a quarter if it's stored). A level needs 60% of what the hunter's does, and
  a shadow can't pass the hunter's level. **So a shadow he fights with is nearly always at its cap.**
- Small shadows only change grade once, at level 20. Nobody is near level 20, so every small shadow is Common.
- There is no way to release a shadow.

### 7.2 One of each (the user's decision)

- **The roster holds one entry for each type.** Raising a type he already has gives that shadow XP.
- **A pack type can still stand as several bodies.** Its entry is deployed as 1 to `field` bodies (today's `max`
  numbers, renamed). Each body costs its Command as now, and the lead still costs 1. All its bodies share one level,
  one grade and one XP bar. This keeps "stack little guys to fill out the remainder" (the user, v0.16.0) with one line
  in the roster instead of six. *This is a suggestion: the other reading is one body per type. See section 11.*
- **Flames.** A type he owns now drops flames at its usual chance. Holding F on one sends it into that shadow: the flame
  streaks to the nearest body of that type, or sinks into the hunter's own shadow if none is out. No new window, one sound.
- **How much XP a repeat gives** (`SOUL_XP`, a share of that shadow's next level):

  | Flame from | Share of its next level |
  |---|---|
  | A horde enemy (Fangling, Spiderling, Slag Imp, Thrall, Oathblade) | 20% |
  | Any other small enemy | 30% |
  | A champion (Ridgeback, Leaper, Warden, Golem, Eel) | 50% |
  | A marked enemy | twice its row |
  | Killing a boss he already owns | 50%, every kill, on top of any grade it earns |

  **Target:** a type met in every run of a gate gains about one level a run from flames while it's under its cap. Count
  flames with the run bot (`tools/runs.html`) and tune the shares to that.
- **Past the cap.** XP from play still stops at the hunter's level. **XP from repeat arises can take a shadow up to three
  levels past it.** That is what a repeat is worth to a shadow he already fights with. XP that doesn't fit is kept, up to
  one level's worth, as now.
- **Grades for small shadows.** They rise to Elite at level 8, Knight at 14 and Commander at 20 (today: one grade, once,
  at 20). Boss shadows keep earning grades by Dominance only. **Check this with bots first:** a grade multiplies health
  and damage (1.3, 1.7, 2.2), on top of 8% a level. If packs get too strong, small shadows use gentler steps (1.15, 1.3,
  1.5) through their own table.
- **The failed-first-Arise gift** (a Fangling) and the "A SOUL" room reward follow the same rule: XP if he owns the type.
- **The signature wheel** shows one entry for each type. The nearest living body performs it.
- **Fangling's Pack Sense** still counts the other Fangling bodies beside it.

**Save (version 12).** For each type with more than one entry: keep the one with the highest grade, then level. Add up
everything the others earned (the XP of every level they passed, plus what's in their bar) and give it to the kept one,
under the cap rule above. Set `out` (bodies deployed) to how many of them were deployed, so his squad is the same when
he loads. `deployed` stays true while `out` is above 0, so old code keeps working. Show one hub notice. Test with saves
holding 1, 4 and 6 of a type, deployed and stored, and with a lead among them.

**The Shadows tab** shows each type once, with a small stepper (− 2 +) for pack types and AWAY for one that's been sent
out (7.3). The roster no longer needs pages for a long while: there are 25 types.

### 7.3 Dispatch: sending shadows into a cleared gate

Shadows he isn't taking go to work. **The better a shadow's grade, the more it brings back** (the user's decision).

- **Where.** At home (Part D) a small dark gate stands beside the main one: the **Low Gate**. Only shadows use it.
  Until the home is built, the same window opens from the Shadows tab.
- **Opens** when he passes the D-rank exam.
- **Parties.** One party at D-rank, two from C-rank. A party is one to three roster entries. An entry that's away can't
  be deployed until it's back. A pack type goes as one entry, however many bodies it has.
- **Where to.** Any gate whose boss he has beaten.
- **When they come back.** The next time he comes home from a gate run **in which he broke at least one anchor or killed
  the boss.** Nothing runs on a clock, so there is nothing to wait for and nothing to log in for. Exams, the yard, the
  boss lab and the Roll (Part C) don't count. Walking into a gate and straight out doesn't either.
- **What they bring** is worked out from **carry**, and shown exactly before he sends them:

  | Grade | Carry |
  |---|---|
  | Common | 1 |
  | Elite | 2 |
  | Knight | 3 |
  | Commander | 5 |
  | Marshal (Red Gates, Part B) | 8 |

  - A shadow under the gate's suggested level carries half, rounded down (a Common carries nothing there).
  - **Salt:** 3.5% of that gate's `RUN_SALT` for each point of carry, and no more than 40% of it for one party.
  - **Basic materials** of that gate (Ash Pelt, Chapel Silt and so on): one for every two points of carry, rounded
    down, and no more than 6.
  - **Never** keepsakes or broken parts. Those stay tied to fights he wins and parts he aims at.
  - No dice anywhere. The same party in the same gate always brings the same haul.

  | Party | Carry | Kennel (100 salt a run) | Grove (200 salt a run) |
  |---|---|---|---|
  | Three Commons | 3 | 10 salt, 1 Ash Pelt | 21 salt, 1 Mire Scale |
  | Three Elites | 6 | 21 salt, 3 | 42 salt, 3 |
  | Three Knights | 9 | 31 salt, 4 | 63 salt, 4 |
  | A Commander and two Knights | 11 | 38 salt, 5 | 77 salt, 5 |
  | Two Commanders and a Marshal | 18 | 40 salt (the limit), 6 | 80 salt (the limit), 6 |

- **XP.** Shadows that went earn half of what the hunter earned in that run (stored shadows earn a quarter).
- **Coming home.** As he steps out of the main gate, the party climbs out of the Low Gate and sets the haul down in front
  of him. A small window lists it. If a party is still out when he opens the window, it shows where they are.
- **Why it's worth having:** every shadow he raises now has a use, grades matter outside fights, and a long crafting
  list shrinks by about a third without one more thing to do during a run.
- **Check with the run bot:** salt and basics per hour with no party, one weak party and two strong ones. Two strong
  parties should cut the time to craft a gate's set by about a third, not more. If it's more, lower the 3.5%.

**Save.** `away: [{ gate, types: [...] }]`, at most two. On load, drop any type he no longer has and any gate he hasn't
cleared. A party with nothing left in it is removed.

---

## 8. Part G · Options and key rebinding

The user: "key rebinding 100% make an actual menu with volume sliders for music, sfx, etc. and anything else needed to
be toggled, make it polished".

### 8.1 Today (checked in the code)

- **Keys.** `Input` stores keys by their physical position (`event.code`). Every system reads a literal key
  (`Input.pressed.KeyC`): about 30 lines in 10 files. About 18 more lines print a key's name as text ("HOLD F",
  "M / TAB"), and the action bar, the controls window and the footers have their own fixed labels. There is no table of
  actions. The middle and side mouse buttons aren't read.
- **Sound.** Every one of about 400 sounds is made in code and goes straight into one volume, fixed at half. The only
  thing apart from it is the low drone. There is no music, no volume setting and no mute.
- **Options.** The title's OPTIONS panel has art style, depth blur and cutscene length. CONTROLS is a fixed table of
  text with RESET SAVE on it.
- **Pause.** C or Escape in a run opens the status screen, and that is the pause. Escape at the hub goes to the title.
- **Widgets.** Buttons and tick boxes. No slider, nothing that takes a key, no scrolling list.
- **Saves** live only in this browser. Clearing its data deletes everything.

### 8.2 Actions

One new file, `js/core/binds.js`, holds every action and what it's bound to. Nothing else in the game names a key.

- `Bind.down('dash')`, `Bind.pressed('dash')` and `Bind.label('dash')` replace every literal key and every printed key
  name. `readCtrl()` in `js/game.js` is the main place to change. `SLOT_KEYS` becomes the four skill actions.
- **Each action has two slots,** so a mouse button and a key can both do it.
- Mouse buttons count as keys: left, right, middle and the two side buttons.
- Bindings are saved with the settings, merged over the defaults one action at a time, so a later build can add an
  action without disturbing anyone's keys.
- The browser is stopped from acting on any bound key (today that list is fixed: Space, Tab, Q, E, F).
- **Labels follow the player's keyboard.** Keys are stored by position, so on a French keyboard the default "W" is
  printed on the key as Z. Where the browser can say what's printed on a key (`navigator.keyboard.getLayoutMap`), show
  that. Otherwise show the position's name.

| Group | Actions | Default |
|---|---|---|
| Move | Up, left, down, right | W A S D |
| Fight | Light attack, heavy attack, dash, potion | Left button, right button, Space, 1 |
| Skills | Skill 1 to 4 | Q E R T |
| Shadows | Command (tap to send them in, hold for the signature wheel, hold on a flame or a fallen shadow, hold to Arise) | F |
| Other | Interact and talk, map, status, fold the controls window | F, M and Tab, C, H |
| Fixed | Menu and back | Escape |

- "Command" stays one action. Splitting its tap and its hold into two keys would change how raising and the wheel
  feel, and nobody asked for that.
- Escape is never rebindable, so there is always a way out of any menu.
- Menus are steered with the arrow keys, Enter and Escape as well as the mouse, whatever the bindings are.

### 8.3 The menu

One full-screen menu, drawn in the game's pixel style, opened from the title and from the pause menu. A column of pages
on the left, the page's rows on the right, and one line at the bottom that explains whichever row the mouse is on.
**Every change takes effect at once and is saved at once.** There is no APPLY button. Each page has DEFAULTS.

**CONTROLS**
- A scrolling list of every action, in the groups above, with its two slots drawn as key caps.
- Click a slot: it reads PRESS A KEY. The next key or mouse button takes it. Escape cancels. Right-click clears a slot.
- **A key already in use swaps.** The other action takes the key this one had, and both rows flash once, so nothing is
  ever left unbound by accident. A fight action can't have both slots empty.
- RESET ALL, with a confirm.
- Every key shown anywhere else follows at once: the action bar, the folding controls window, hover tips, prompts,
  talent and skill text, the yard's slate.

**SOUND**
- Six sliders, 0 to 100 in steps of 5: **MASTER, MUSIC, EFFECTS, VOICES, AMBIENCE, INTERFACE.** Letting go of one plays
  a sound of its kind at the new level.
- MUTE WHEN THE GAME ISN'T IN FRONT (on by default).
- **How.** `js/core/audio.js` gets one volume node for each kind, all feeding master. `Sfx.play(name)` looks the sound
  up in a small table of kinds and routes it. Anything not listed is an effect. Interface: clicks, deny, learn, level
  up, the wheel. Voices: everything made with `voice()` (roars, snarls, calls). Ambience: the drone, and far-off room
  sounds like the chapel's bell. Sounds that are scheduled to play later must remember their kind, so check every one
  that uses a timer.
- **MUSIC has nothing behind it yet.** The slider and its volume node are built now, so music only has to be plugged in
  when it exists. Until then the row says "no music yet".
- Master at 100 is exactly today's loudness.

**DISPLAY**
- ART STYLE (A or B) and DEPTH BLUR, moved from the old panel.
- FULL SCREEN.
- SCREEN SHAKE, 0 to 100.
- IMPACT FLASHES: full or soft (soft dims the white frames on big hits, for anyone they bother).
- DAMAGE NUMBERS: all, mine only, off.
- FRAME COUNTER.

**GAME**
- CUTSCENES: sped up on repeat, or always full (moved).
- CONTROLS WINDOW: open, folded, hidden.
- KEY TIPS when the mouse rests on the action bar: on or off.
- HOLD LEFT BUTTON TO KEEP ATTACKING: on or off.
- HOLDS: hold, or press once to start and again to stop (for raising, re-forming and Arise).
- SPRINT OUT OF FIGHTS: on or off.
- WARNING COLOURS: the usual red and blue, or a second pair chosen for colour-blind players. With the second pair, the
  counter flash also gets a pattern, so it never depends on colour alone.
- TEXT SPEED for talk at home, and its blip on or off.

**SAVE**
- EXPORT: copies the save as a code, and offers it as a file.
- IMPORT: paste a code or pick a file. It is checked first, then a confirm shows the level and rank it holds before
  anything is replaced.
- RESET SAVE, moved here from CONTROLS, with a typed confirm.
- The build's version.

### 8.4 The pause menu

- **Escape, in a run or at home:** RESUME, OPTIONS, STATUS, and LEAVE THE GATE with a confirm (MAIN MENU at home). In a
  Red Gate the confirm says what leaving gives up.
- C still opens the status screen directly.
- The game is stopped while it's open, as the status screen stops it today.

### 8.5 New widgets (`js/ui/pixui.js`)

`slider` (a row of pips with a diamond handle, dragged or stepped with the arrow keys), `choice` (‹ value ›), `keyCap`
(a drawn key with its label, and the listening state), `scrollList`, and `confirm`. All drawn as pixel art like the
rest. Buttons only react to a press today, so the slider is the first widget that follows a held mouse button.

### 8.6 Checks

- A test page that rebinds every action to something else, then runs the `play` suite with the new keys.
- A check that no file but `binds.js` and `util.js` contains a literal key name.
- Every swap case, clearing, RESET ALL, and reloading with old settings that have no bindings in them.
- Each slider at 0 silences its kind and nothing else. Check the scheduled sounds especially.
- Export, wipe, import: the save comes back the same. A damaged code is refused with a clear message.

---

## 9. The builds

**One at a time. The user plays each before the next starts.** Version names are suggestions. Each build updates
`04-build-order.md` with an "As built" entry and ends with a short checklist for the user.

| # | Version | Part | Size | What's in it | The main question |
|---|---|---|---|---|---|
| 1 | v0.28.0 | A | L | The run is kept between floors and through TRY AGAIN. Fallen hunters and the first eight memories. Grave lights. The fire shows the floor. The Undertaker and ten boons. Sealed Vault and Borrowed Dead | Does a run feel different from the last one? |
| 2 | v0.29.0 | B | L | Red Gate rules, the variant, Marshal, the red tab (on today's hub until the home exists), Red Ashfang and Red Bell Warden | Is Red a new fight, or the old one with more health? |
| 3 | v0.30.0 | G | M | The options menu, rebinding, six volumes, the pause menu, save export and import | Is anything missing from the menu? |
| 4 | v0.31.0 | D | L | **Sketch first.** Then the home, the gate picker, the seat, four people and their first hundred lines | Does coming home feel like something? |
| 5 | v0.32.0 | F | M | One of each, repeat arises as XP, grades for small shadows, the Low Gate and Dispatch | Is the haul worth sending them for? |
| 6 | v0.33.0 | E, C | M | The yard, the post, the slate, six drills, and FIGHT AGAIN at the desk | Did the yard teach anything a gate hadn't? |
| 7 | v0.34.0 | B | L | Red Matron Silk and Red Vael. Red Thole once his additions are agreed | Which Red boss is the best fight? |
| 8 | v0.35.0 | C, A | L | The Roll, titles, the scarf colours, two gates' lost parties, their lanterns at home, Old Wound | Is there a reason to keep playing after the Grove? |

**Playtest checklists** (five things to do and look for; the builder adds anything new at the time):

1. *Run rewards.* Take a memory and say whether you'd pick the other next time. Find a grave light by its hum. Buy a
   second boon and say whether 80 salt felt right. Die to a boss and TRY AGAIN: are your memories still there? Close the
   game on floor 2 and resume.
2. *Red Gates.* Open the Red Kennel. Say what you noticed first about the boss. Say which new move you liked and which
   felt cheap. Leave a Red run on purpose and say whether losing the haul felt fair. Try for a Marshal.
3. *Options.* Rebind dash and two skills and play a floor. Bind a key that's taken and see the swap. Turn effects down
   and voices up. Export your save. Say what you looked for and didn't find.
4. *Home.* Walk to the gate and pick one. Talk to all four people, then clear a boss and talk to them again. Sit on the
   seat. Say who you'd want to hear more from, and whether anything is too far to walk to.
5. *Shadows.* Load your old save and check your squad is the same. Raise a type you already own and watch where the
   flame goes. Send a party and come back from a run. Say whether the haul was worth it.
6. *Yard.* Do The Step and The Answer. Read the slate for your weapon. Call in a monster you find hard. Fight a boss
   again from Act II. Say what the yard still doesn't let you practise.
7. *More Red.* Clear each. Say what you'll remember from each fight.
8. *The Roll.* Run it once. Say where you died and whether you'd go again. Find a lost hunter and go and look at the
   lanterns.

**Don't run two of these at once.** Builds 3 and 4 both change how the hub reads input, and builds 1 and 2 both change
`G.run` and `startRun`.

---

## 10. What changes in the save

The save is at version 11. A new top-level field needs no migration: it gets its default from `newSave()`. Only the
shadow merge does.

| Build | Save | Settings |
|---|---|---|
| 1 | `run` (the kept run), `mems` (memories he has taken once), `boonsSeen` | |
| 2 | `bosses[type].red`, a sixth feat for each Red boss, grade 4 allowed | |
| 3 | | `binds`, `vol`, `muteAway`, `shake`, `flashes`, `numbers`, `fps`, `keysWindow`, `tips`, `holdChain`, `holds`, `sprint`, `warnColours`, `textSpeed`, `blips` |
| 4 | `said` (lines heard) | |
| 5 | **Version 12:** one entry for each type, with `out`. `away` | |
| 6 | `drills`, best Dominance for each boss | |
| 8 | `roll` (bests and splits), `titles`, `title`, `scarf`, `lost` | |

Every build is tested with a save from the version before it, and with a new game.

---

## 11. Decisions for the user

**Answered 2026-12-05:** 2. Sealed: three tries at a Red boss, then the gate throws him out and the haul is lost (built
in v0.42.0). 4. Hazard rooms: a choice of memories, more of them the harder the room (built in v0.42.0: 2, 3, 4 by floor,
a Red floor counts one harder; the old marks stay only as a fallback when no memory is left). 6. An opening: yes
(built in v0.42.0, `js/ui/opening.js`). 3. Red Chiyo and the Living Sheath: later. The user wants every other system
working well before the next boss.

None of these stops build 1.

1. **Packs.** One roster line for each type, fielded as several bodies (7.2), or strictly one body of each type? The
   first keeps today's squads. The second is simpler and makes every squad a mix.
2. **Sealed.** In a Red Gate, is losing the haul when he leaves enough, with as many tries as he likes (3.2)? The
   harsher choice: three tries at the boss, then he's thrown out.
3. **Red Thole, Chiyo and the Living Sheath.** Their ideas, or written unseen into the spoilers file?
4. **Hazard rooms.** Keep the five plain stat marks, or give a choice of two memories there instead?
5. **Home.** Its name, the four people and their names, after seeing the sketch. And the tone of the lines, after
   seeing ten of them.
6. **An opening.** The game starts at the hub with no first scene. A short one could come with the home build, or
   later, or not at all.
7. **The order** in section 9.

---

## 12. Not in this plan

- **Controller support.** The action table in Part G is built so a pad can be added without touching the game again.
  It stays on the later list in `04-build-order.md`.
- **Music.** Its slider is ready for it.
- **A sound pass and a "copy my run stats" button.** Suggested, not answered.
- **Co-op, the endless tower, daily quests and the Penalty Zone.** Still where `04-build-order.md` and
  `02-combat-and-skills.md` left them.
- **Later, from `06-dungeons.md`:** the Leak, the old root, the champion's den, the Undertaker turning up on other
  floors, omens, and the rest of the lost parties.
- **Jobs' masters and altars** from the older three-job plan. The two jobs shipped in v0.23.0 without them.

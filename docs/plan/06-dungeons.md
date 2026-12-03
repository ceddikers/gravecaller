# Dungeons: three floors to explore, with a portal to find on each

**Status (2026-12-02): a proposal. Nothing here is approved, and none of it is in the game.** There is a test map
generator in `tools/dungeons/`, which isn't in git.

The user asked for: "more in depth dungeon design thats more than just 3 rooms into the boss, like maybe each dungeon
is randomly generated like a poe2 map esque and you need to clear out rooms and find the boss portal". After seeing
the first version, which had one map per gate, they suggested: "or maybe like 3 floors but each floor is like 3x the current length? like you
need to find the portal for the next floor". Then: "I think maybe 7-9 minutes in a full 3 floor clear before boss ideally?
but each floor needs to give the player reasons to explore, what are some things we can give to entice exploration?"

**Decided by the user (2026-12-02):** three floors, each with a portal to find. **About 7 to 9 minutes for all three before the
boss.** Once a gate's boss is beaten, he can **start on floor 3**. Each portal needs **some** of the floor's anchors, not every room.

**Also decided:** "a full 3 floor clear" means **playing through all three floors**: the anchors he needs, the fire, both reward rooms
and the light. That takes about 8 minutes (section 9). Clearing every room would take about 10½, and nobody has to.
**All the rewards in section 6 were approved** ("they all look good"), and the user added a merchant offering one of three
boons. The details of each are still suggestions.
Everything beyond the user's words is a suggestion. Any game named is there for its feel: the places, rules and art are our own.

---

## 1. The short version

- Each gate has **three floors**, new every run. Each floor is **one connected map** he walks through without loading.
  **A portal on each floor leads down to the next,** and the third leads to the boss. The only fades are at portals.
- Each map starts dark and is **uncovered as he explores**. Its portal is somewhere in it, and it's shut.
- **Anchors** hold it shut. Each is in a room with one of today's goals. **Break enough of them, in any order**, and
  it opens. There are always more than he needs, so he chooses which to do. This replaces choosing between two doors.
- **Each broken anchor points toward the portal,** so searching gets easier as he clears.
- The rest of the map has packs to cut through, fires to rest at and things worth finding.
- **Every gate has its own shape,** and changes in its own way each time an anchor breaks.
- The last portal leads to today's boss room. **No boss fight changes.**

## 2. One floor

1. He arrives in a safe room. A floor has nine places: the way in, the portal, a fire, two reward rooms (section 6),
   two or three anchor rooms, and one or two halls.
2. He explores. Packs are scattered through the halls, asleep or wandering, and wake when he gets close. He can fight,
   pull a pack back into a better spot, or run past.
3. He finds an anchor room. Its icon shows on the map, so he knows the goal before he starts.
   **It stays quiet until he hits the anchor.** Then the ways out close, the goal starts, and they open when it ends.
   He can also walk straight through. This matters on the Long Stair, where anchor rooms are on the only way down.
4. The anchor breaks. A **thread of light** runs from it toward the portal. It gives a direction, not a distance or a
   route. A faint mark at the edge of the screen keeps that direction. Rooms next to the anchor appear on his map.
   No words say any of this.
5. The gate changes (section 5).
6. If he reaches the portal early, it stands there shut, with one dark mark for each anchor left. The marks light up as
   anchors break. The last one opens it, with a sound that carries across the whole map.
7. On floor 3, the gate's **doorkeeper** waits at the portal: its biggest road enemy, with one of the marked's
   traits. It appears when the portal opens, or when he arrives if it's already open.
8. He goes through, or clears the rest first. The portal stays open, but **he can't go back up** once he leaves a floor.

### The three floors

| Floor | What it's for | Anchors needed |
|---|---|---|
| **1** | Easier enemies and the smaller mixes. Gets him moving | 1 of 2 (C: 2 of 3) |
| **2** | Bigger enemies join in | 2 of 3 |
| **3** | The gate's own shape, its hardest mixes, the doorkeeper, then the boss | 2 of 3 |

Floors should also look different from each other. The kennel can already go from its upper rooms to the colder
lower ones. The other gates need a second look for their lower floors.

**Goals are dealt for the whole run,** like cards from two decks of the five: never twice on one floor, and never more
than twice in a run. He needs five anchors in E and D (six in C), so the ones he picks can always be different. New goals
would still help, since there are eight anchors in a run.

### Fighting a boss again

Three floors before every try would make raising bosses and breaking parts very slow. So **once he has beaten a gate's boss,
he can choose to start on floor 1 or floor 3** (the user agreed). Starting on floor 3 only pays for floor 3, and he starts with
the usual three potions. The boss's XP and parts stay the same. **But some rewards only come from the first two floors**
(section 6), so the full run is worth doing again.

### Leaving partway

A full run is long enough to be interrupted. **Save at the start of each floor** (which gate, map, floor, health, potions and
pay), so he can continue from there. Each floor comes from a number (its seed), so this takes very little space. Anything
already paid on a floor isn't paid again if he replays it. Returning to the hub by choice ends the run.

## 3. What's on the map

| Place | What it's for |
|---|---|
| **Way in** | Safe. It's also the first place on each floor he can come back to after dying |
| **Anchor room** | One of today's goals: kill everything, gatestones, the marked, three seals or iron floor. Never the same one twice on a floor. Breaking it also gives one of today's door rewards, shown next to its icon |
| **Hall** | Packs that aren't locked in. Clearing it is up to him |
| **Quiet fire** | Somewhere to come back to. He takes one gift (as today), and can change his squad. Lighting it brings back fallen shadows. There's one on each floor |
| **Fallen hunter** | One on every floor. See section 6 |
| **Find** | One on every floor, a different one each floor. See section 6 |
| **Portal** | A landmark that looks different in each gate |

**The Burning Road** is 4,700 units long, too long for one place on the map. Until it's reworked, the new maps
leave it out. Later it could be a risky shortcut between two far-apart rooms.

**More layouts are needed.** The Drowned Chapel uses only four fight layouts today, plus two for iron floors, and
some will repeat in one map. The generator mirrors layouts left to right, which helps but doesn't solve it. Each gate
should get two or three layouts of its own, with doorways on all four sides.

## 4. Every gate has its own shape

**Floor 3 always has the gate's own shape.** The first two floors borrow from the other five, so a run never
has the same shape twice.

| Gate | Floor 1 | Floor 2 | Floor 3: its own shape |
|---|---|---|---|
| **Ashen Kennel** | Procession | Courts | **Warren.** It grows a different way each time, with up to two loops |
| **Drowned Chapel** | Courts | Procession | **Cloister.** A ring of rooms with the boss portal in the middle. He circles it until he finds a way in |
| **Silk Hollow** | Warren | Courts | **Burrow.** A hub with dead ends. Web curtains can be cut open as shortcuts |
| **Hall of Broken Oaths** | Cloister | Warren | **Procession.** One long way up the middle, with rooms off both sides and the portal at the end |
| **The Long Stair** | Warren | Cloister | **Descent.** Starts at the top and switches back and forth on the way down, with one ledge to drop from |
| **The Unswept Garden** | Warren | Cloister | **Courts.** Lots of ways between rooms. The easiest to get lost in |

## 5. The gate changes when an anchor breaks

Each broken anchor changes the rest of that floor a little, so the end of a floor feels different from its start. Floor 1 changes least, and floor 3 most.
**Warnings are never hidden, and the way to the portal is never blocked.** Changes happen only in halls and passages
away from him. Enemies they add pay nothing, so they can't be farmed.

| Gate | What changes |
|---|---|
| **Ashen Kennel** | A far-off pen bursts open with a howl, and one more pack starts hunting through the halls |
| **Drowned Chapel** | The water rises a step in the halls, with more Eels in it. It never gets so deep in an anchor room that its goal isn't fair |
| **Silk Hollow** | New webs cover some halls he has cleared, and a few spiderlings come back. His cut curtains stay open |
| **Hall of Broken Oaths** | A row of the dead along the middle way stands up |
| **The Long Stair** | More of the watch comes up from below to meet him |
| **The Unswept Garden** | The petals on the floor start drifting, and they drift toward the portal |

## 6. Reasons to explore

The quickest way through a floor takes about 1½ to 2 minutes. Exploring it properly takes about 3. That extra minute
needs to pay off, in three ways:

- **Something for this run:** power he takes into the boss fight.
- **Something to keep:** progress that lasts after the run.
- **Something to see:** a surprise in the moment.

Every reward has to be **seen or heard before he reaches it**, from a passage or the next room. Exploring should mean following
something interesting, not checking every room. **None of them is luck in disguise:** what each floor holds is dealt like the goals,
and a find he hasn't done yet comes before one he has.

### On every floor

**Fallen hunter: a memory for this run.** A dead hunter sits against the wall, with a soft blue light over them. He takes
**one of two memories**. Each changes how one of his attacks or skills works, until he leaves the gate, boss fight
included. A full run gives three, and a run started on floor 3 gives one. **This is how floors 1 and 2 make the boss fight
different.** Rules: a memory changes how something works, and never just adds a percentage. It never copies a talent, a skill
version or an item, and it never hides a boss's warnings. Bosses are balanced without memories, which also have no effect on
Dominance. Four ideas:

| Memory | What it does |
|---|---|
| **Kindling** | His dash leaves a short trail of black flame |
| **Old Grip** | His third light attack in a row also throws a knife of shadow at the nearest enemy |
| **Shared Breath** | The first potion he drinks in each fight also heals his shadows |
| **Long Shadow** | His lead shadow copies his heavy attack finisher, a moment later |

**The grave light.** A single pale flame on each floor, always off the straight way to the portal. Its glow and a low
hum carry about 1,100 units, so it can be seen through a passage. Touching it lights it. **Lighting all three in one run makes
the boss easier to raise:** +10 to the Arise chance, or one more keepsake if he already has that shadow. This is a reward that
only a full run can give.

**The fire shows the floor's rewards.** Lighting a quiet fire marks every reward on this floor, and its light, on his map. It
doesn't mark the anchors. Exploring after that is about choosing, not checking every room.

### The find: one each floor, different every time

| Find | For | What it is |
|---|---|---|
| **The Lost Hunter** | Keep | Every gate holds a party of four hunters who went in and never came out. A full run always finds **one he hasn't found yet**, on floor 1 or 2. Each leaves one line in his record, and adds their memory to the ones fallen hunters can offer. **Finding all four** gives a recipe for a charm made from that gate's boss. Silk, Thole and the Unswept Garden have no items yet, so this is where theirs can come from |
| **Borrowed Dead** | This run | A strong enemy's flame over its body. Raised, it fights for him on the rest of the floors and in the boss fight, at no Command cost. It can be something he can't keep yet |
| **Old Wound** | This run | Something the boss left behind: Ashfang's broken chain, a cracked bell, Silk's old moult, a broken oath-sword. Breaking it means **one of the boss's parts starts the fight cracked**, so it takes less to break. It helps with crafting and doesn't spoil any of the fight |
| **Sealed Vault** | Keep | Grave salt, and whatever was sealed in with it, which wakes as he breaks it open |
| **Leak** | Keep | Another gate showing through. He fights its enemies until it closes, and gets one keepsake from that gate's boss. Then he can craft that gate's items without going back. Only gates he has entered can leak |

A run started on floor 3 gets one memory and one of the last four. **The Lost Hunter and all three lights only come with a full run.**

### The merchant: one of three boons

The user's idea: "maybe a merchant too where you can choose from 1 of 3 boons". **The Undertaker** sits at the quiet fire on
**floor 2**, in the middle of a full run, so he adds no room and almost no time. He's a hunter who never left, selling
what he took from the ones who didn't either. He offers three boons, and **one of them is free**. A second costs
**80 grave salt**, so salt for crafting can be spent on power for this run instead. He doesn't appear on floor 3, so runs
started there don't meet him.

**A boon changes the rules of the run, while a memory changes one of his attacks.** Boons follow the same rules as memories:
nothing is only a percentage, and nothing copies a talent, item or bond. They last until he leaves the gate, boss fight
included. The three on offer are dealt like the finds, and ones he hasn't seen come first. Six ideas:

| Boon | What it does for the rest of the run |
|---|---|
| **Spare Flask** | One more potion now, and he can carry one more |
| **Lantern Oil** | Each floor's rewards and light are on his map as soon as he arrives |
| **Banked Coals** | Each quiet fire can be rested at a second time |
| **Restless Dead** | Flames stay until he leaves the floor |
| **Grave Tithe** | Every pack he clears leaves 6 salt. Packs don't come back, so it can't be farmed |
| **Black Banner** | His fallen shadows re-form by themselves after 20 s, at no mana cost |

### Extras that don't need a room

### Ideas taken from Sephiria

The user asked for ideas from **Sephiria** (2026-12-02). Its floors are a map of rooms. You pick a route, and an icon shows
what each room holds. You can fast travel back to rooms you've visited, and cracked walls hide secret rooms. Only the ideas
are borrowed here. Its names, art and items are not.

| Idea in Sephiria | What it becomes here | When |
|---|---|---|
| Every route shows an icon of what's ahead | ~~**Doorway signs.**~~ Built in v0.21.0, then **taken out (user, 2026-12-03): "the markers for the rooms like a campfire for the rest room etc, arent really needed".** The small map and the icon over each anchor are enough | Removed |
| Fast travel to any room visited | **Shadow road.** *(Built 2026-12-03, at the user's request.)* With the large map open (M or Tab) and no fight going on, he clicks a room he has visited that has no enemies left. He sinks into his shadow and comes up there about a second later, with his shadows. The portal room only once it's open. The map says why a room can't be reached | Built |
| Secret rooms behind cracks, often high on the wall | Already planned as **cracked walls**. The crack shows on the top edge of a wall, where Sephiria puts it, so it can be seen from across a room | Step 2 |
| Optional mini-boss for better rewards | **A champion's den.** In about half of floors, one hall holds a lone champion from the gate's road with one of the marked's traits. Beating it lets him choose his next memory from **three instead of two** | Step 2 |
| One run-changing "miracle" per run, from a room with nothing else in it | **The old root.** In about one run in three, one small room on floor 1 or 2 holds a single great boon for the whole run, chosen from two. Nothing else is in the room, so finding it feels like a find | Step 4 |
| A wandering merchant who sometimes appears, with better prices | The **Undertaker** stays at floor 2's fire. In about one run in four he also turns up, once, in a hall on floor 1 or 3, with one more boon to choose from | Step 2 |
| Paying health for a reward; a fountain that can go well or badly | **Bleed for it** stays at the fire. No luck rooms that change stats: the plan keeps luck to *whether* something comes, never *what* it gives | Not taken |
| A big room of waves | Already what the **Slaughter** anchor is | Already planned |
| Grid of items that boost their neighbours | Not a dungeon idea. Builds stay in talents and gear | Not taken |

### Still to design

- What a lost hunter's line says, and the four memories each party leaves behind.
- Eight to twelve memories in all, so a run doesn't keep offering the same ones.
- Eight to ten boons, and a look for the Undertaker.
- Where each gate's old wound is, and which part it cracks. They must not spoil any staged moments.

## 7. Pay, shadows and dying

**A full run pays twice what the gate's road pays today,** for both XP and salt. Today's XP is 425 in the kennel, 345 in the
chapel, 444 in Silk Hollow, 600 in the hall, 698 on the Stair and 846 in the garden. Floor 1 pays 25% of the
doubled total, floor 2 30% and floor 3 45%. **So floor 3 alone pays 90% of what today's road does.**

- On each floor, the anchors he needs pay **75%** of its share between them. Each extra anchor pays half as much as a needed one.
- Every pack in the halls shares the other **25%**, however many packs there are.
- Clearing a whole floor pays 109% to 138% of its share. Finds pay their own rewards, never XP.

**Why twice, and not three times?** This model uses today's XP needs, the main road and boss XP. It leaves out exams, extra
rewards and extra anchors, and assumes every run starts on floor 1. It shows his level on reaching each gate. The number in
brackets is the level the gate recommends.

| Road XP | Clears of each gate | Chapel (4) | Silk (6) | Hall (7) | Stair (9) |
|---|---|---|---|---|---|
| Today's | 2 | 4 | 5 | 7 | 8 |
| **Twice** | **2** | **5** | **6** | **8** | **9** |
| Three times | 2 | 5 | 7 | 9 | 10 |
| Three times | 1 | 4 | 5 | 7 | 8 |

Three times only fits if he beats each boss once, but Arise and crafting need more wins than that. Full runs still
give less XP per minute than today, so check how levelling feels in the kennel first.

**More enemies mean more flames.** Packs in the halls should have a lower flame chance than today's 5 to 6%, so that
a full run leaves about as many flames as now. Tune this by counting flames in bot runs. Flames show on the map, so
45 s is still enough to go back for one nearby.

**Shadows are no longer brought back for free in every room,** because there are no separate rooms to enter. They
can still be re-formed with mana, and quiet fires bring back all of them. If a shadow falls too far behind, it
sinks into the floor and comes up beside him.

**Dying** puts him at the last fire he lit on this floor, or its way in, **on the same map**. He never loses a floor. Broken anchors stay broken, dead packs
stay dead, and surviving enemies heal. He comes back with full health and as many potions as he had at that fire.
Anything already paid isn't paid again. Dying to the boss still restarts at the boss.

## 8. The map on screen

- **A small map in a corner.** It shows only where he's been, plus flames, fires and unbroken anchors he has found. It also shows
  the rewards on this floor once he has lit its fire.
- **A large map** on **M or Tab** (the user asked for both, 2026-12-03), drawn over the game. He can keep moving with it open. *(Built: outlines of the places he knows, passages he has seen, anchor goals that dim once broken, the fire, the portal and the way he faces, with a key.)*
- All of it is **pixel art**, like the rest of the interface, and tilted like the floor, so up on the map is up on screen.
- A row of marks shows how many anchors are left. Three smaller ones show which floor he's on, and three more show the lights. There is no objective text.

---

## 9. The test generator

`tools/dungeons/gen.js` makes the maps. It reads the game's real room layouts and changes none of the game's code.
`tools/dungeons/index.html` shows the maps and lets him walk through them at the real running speed, with fog, anchors,
the thread, the reward rooms, the lights and all three floors. Walking into an anchor room for about a second breaks its anchor, so fights are skipped.
`tools/dungeons/dungeon-maps.html` is a one-file copy of that page. After changing the others, rebuild it with `python tools/dungeons/bundle.py`.

**How it works:** the gate's shape picks the places and how they join. Each place gets a job based on how far it
is from the way in. Then it gets a layout with clear floor where its doorways need to be. The places are moved
until the passages line up, and the finished map is checked. If a map fails, the generator tries again. The same
seed always makes the same map.

**Every map it keeps passes these checks:**

- The biggest body that can walk (49 units) can reach every place and every goal, without opening any shortcuts.
- **No wall hides the floor.** A room's back wall would cover 452 units of floor behind it, so only a passage
  through that wall can go there. Passages have low walls, which need 160 units. Passages up and down the screen are always straight.
- Nothing overlaps, and no passage is longer than 1,100 units (under 4 s of running).
- The walk to the portal is at least 45% of the walk to the farthest place.

`node tools/dungeons/test.js 100` makes 100 runs for each gate (add a gate's name to test only that one). It also checks how goals, finds and lights are dealt out. It breaks a map in eight different ways, and the
checks have to catch every one.

**Results (2026-12-02, nine places to a floor):** 100 runs for each gate, so 1,800 floors. **None failed.** Within each
gate, no two floors were the same. All eight broken maps were caught, and every run was dealt its goals, finds and lights
correctly. The times are typical (the median) for all three floors, before the boss:

| Gate | Quickest | Lost, with no help | **Explores** | Everything | Floor 3 only, exploring |
|---|---|---|---|---|---|
| Ashen Kennel | 5:03 | 7:05 | **8:18** | 10:46 | 3:12 |
| Drowned Chapel | 5:04 | 7:11 | **7:58** | 10:27 | 2:49 |
| Silk Hollow | 5:13 | 7:07 | **8:28** | 10:55 | 3:27 |
| Hall of Broken Oaths | 5:04 | 7:08 | **8:11** | 10:49 | 3:09 |
| The Long Stair | 5:44 | 7:10 | **7:55** | 10:09 | 2:56 |
| The Unswept Garden | 5:41 | 7:29 | **8:23** | 10:43 | 2:57 |

- **Quickest:** knows the map, and breaks only the anchors he needs.
- **Lost:** breaks only the anchors he needs, without a map and without the thread. A real player should do better.
- **Explores:** the anchors he needs, the fire, both reward rooms and the light.
- **Everything:** every room and every anchor.

"Explores" and "Everything" go to whatever is nearest next, so the best order is a little shorter. They include fighting every
pack in their way.

**Running times are measured on the maps. An anchor is counted as 30 s, based on today's rooms taking 24 to 35 s in bot tests.
The other fight times are guesses:** 14 s a hall, 12 s a reward room, 4 s a fire, and 15 s for the doorkeeper. Dying, resting and looking
at the map aren't counted. Clearing everything is about 4 minutes of running, 4 of anchors, and 2 or so of the rest.

**Making floors:** a typical floor took about 50 ms, with six tests running at once. The slowest took 230 ms. Make the next floor
during the fade. In the test page, a scripted hunter got through all three floors to the boss in every gate. On the way, it found
each floor's rewards and all three lights.

## 10. What building it would take

Boss rooms, boss fights, the hub and exams stay as they are. **This is still a big change,** because almost everything on
the road assumes one rectangular room. The main pieces:

| Part | Today | What it needs |
|---|---|---|
| **Walls** (`keepInRoom`) | Stops everything at the edges of one rectangle | Walls that follow the rooms and passages. Dashes, leaps and knockback mustn't go through them |
| **Other uses of the room's size** | About 60 lines outside the room art look like they use it | Check each one. Many goals, spawns and effects should use the place he's in instead |
| **Finding the way** (`Nav`) | Works out routes between every pair of corners, which gets much slower as corners are added | Routes inside each place, plus routes from place to place |
| **Room pictures** (`bakeKennel`) | One picture for each room. Painting one took up to 0.6 s in v0.15.2's tests | A picture for each place and passage, painted a bit at a time before he gets there and dropped once he's far away. Walls need doorways anywhere along all four sides |
| **Enemies** | All of them are active | Packs stay asleep until he's close, and sleeping packs cost almost nothing. Keep today's limit of 14 arriving at once, and count awake packs toward it |
| **Goals** | Each owns the whole room | Each runs inside its own place and can close and reopen the ways out |
| **Water and webs** | Cover one room | Work for each place, without a visible edge in the doorways |
| **Camera and light** | Fit one room | Move smoothly between places, and use only the lights nearby |

**Speed is the biggest risk.** Floors help, because only one is loaded at a time and the fade hides the first few rooms
being painted. But as one picture, a floor is still up to about 10 million art pixels, or roughly 40 MB, so it still can't be
painted all at once. Crowds are already the game's slowest moments, so test them in
the flooded chapel before any other gate is converted.

### Build order

Each step is playable, and he should play it before the next one starts. Keep the old road behind a switch until step 2
is approved.

1. **One plain kennel floor.** *(Built 2026-12-02, not yet played or committed. `js/world/floor.js`, `js/pixel/floor-art.js` and a copy of
   the generator in `js/world/dungeon-gen.js`. It uses the kennel's third floor, pays what the old road paid (425 XP), and has
   doorway signs from the Sephiria ideas. Add `?road` to the address for the old road.)* Walk through a generated floor that uses today's art, with packs, two kinds of anchor, the
   thread, the small map, returning to a fire after dying, and a portal to Ashfang. **Goal: find out whether exploring
   is fun, and whether the floor is the right size.** Don't build the other floors until it is. This is the cheapest time to change the length.
2. **The whole kennel.** Three floors, saving between them, starting on floor 3, all five anchor goals, fallen
   hunters with their first memories, the grave lights, the kennel's lost party, Borrowed Dead, the Sealed Vault, doorway
   art, the large map, the doorkeeper, the howl and new layouts. Bots check the time, pay, levels, flames and speed.
3. **The D-rank gates,** starting with the Drowned Chapel because it's the hardest on speed. Each gets its shapes, a
   look for its lower floors, its change when anchors break, and layouts of its own. Then the Unswept Garden, once
   Chiyo's fight is finished.
4. **More reasons to go back.** The Bargain Stone, Leak, the Burning Road as a shortcut, and **omens**: optional
   changes to a gate whose boss he has beaten, chosen before he goes in, for better pay. Omens change the road and
   never hide a warning. They're separate from Red Gates.

**Don't start while another session is changing `game.js`, `goals.js` or `rooms.js`.** On 2026-12-02, Chiyo's session was.

## 11. Decisions for the user

**Decided (2026-12-02):** three floors with a portal on each. About 8 minutes to play through all three before the boss. Starting
on floor 3 once a gate's boss is beaten. Portals that need some anchors. All the rewards in section 6, plus the merchant.

Choices that can wait until he has played step 1: what dying costs, how much the thread shows, which memories and boons
come first, and the merchant's price.

## Built on 2026-12-03 (not yet committed): three floors for every gate

- **Every gate is three floors now**, kennel to grove. The portals on floors 1 and 2 lead down to the next floor (health and
  potions carry over); floor 3's portal opens on the boss. One seed makes all three, so no goal repeats in a run. Pay
  follows section 7: twice the old road's XP, 25 / 30 / 45% a floor. Enemies come from the old road's first, middle and
  last rooms in turn (a room easier on a first kennel run). A "FLOOR ONE / TWO / THREE" title shows coming in.
- **The Drowned Grove** joined the generator. Its own last-floor shape is the **coil**: one way spirals in from an outer
  corner to the portal in the middle, with a single way across between two of its turns.
- **Halls keep coming**: once he's shut in, cracks open in the floor away from him and more enemies climb out as the first
  ones fall, until the hall's count is spent (never more than came at first). "MORE RISING - n" shows how many are left.
- **Hazard rooms** pick one of four hazards when the floor is made, and the floor under it is painted to match: spikes,
  **fire vents**, **swinging blades** on chains, or **falling slabs** that hang on chains, drop and lift away. All warn
  first and hurt his enemies far more than him. **Clearing one gives a boon for the rest of the run** (might, vigor,
  haste, focus or edge; they stack), listed under the anchor marks.
- **Each gate changes in its own way from floor 1 to floor 3**:

| Gate | Floor 1 | Floor 2 | Floor 3 |
|---|---|---|---|
| Ashen Kennel | warm lamps | cold ghost-fire | the scorched pit, embers rising |
| Drowned Chapel | dry stone | the deeper rooms flooded, a far bell | the moonlit nave under water, the bell nearer |
| Silk Hollow | lanterns, a little silk | half the lanterns, more silk, a pair of eyes | a third of the lanterns, silk everywhere, eyes in the dark that shut when he comes near |
| Hall of Broken Oaths | a kept vigil | cracks, dropped swords | black marble, swords planted in rows like graves |
| The Long Stair | clean stone | Thole's rot in the deeper rooms | rot everywhere, and it pulses |
| The Unswept Garden | 25% of her garden's blossom (petals, trees by the walls) | 50% | 85% |
| The Drowned Grove | scraps of shed skin | whole skins, a thin track | great tracks through the mud, and the coil |

Pictures: `tools/floors/shots/`. Every gate's floors side by side: `tools/floors/sheet.html` (python snap.py).

### Every gate's own maps (2026-12-03)

User: "make sure every gate has its own unique maps". Before this, the gates shared five shapes: warren, cloister, courts, procession and burrow. Now each gate has three layouts of its own, after its boss, and no other gate uses them (`js/world/dungeon-gen.js` SHAPES and GATES):

| Gate | Floor 1 | Floor 2 | Floor 3 |
|---|---|---|---|
| Ashen Kennel | **run**: one long run between cages | **runs**: two runs, two ways between them | **comb**: a run with long dead-end rows of cages |
| Drowned Chapel | **cross**: nave to the altar (portal), transept, chapels by the door | **aisles**: nave with an aisle each side | **cathedral**: long transept, chapels round the altar, porch |
| Silk Hollow | **web**: strands from the middle and round it, some round ones torn | **torn**: round strands hold, only two to the middle | **den**: she keeps the middle (portal), only the far strand reaches it |
| Hall of Broken Oaths | **galleries**: two galleries crossing to the dais | **bridges**: one bridge stands, one is broken | **throne**: in by the middle, round the galleries to the throne |
| The Long Stair | **flights**: two wide, four flights down | **landings**: four wide, two flights, a landing below | **descent**: three wide, with a ledge to drop from |
| The Unswept Garden | **path**: round a pond, not quite closed, tea house off it | **stones**: all the way round, stepping stones across | **ponds**: round two ponds to the shrine |
| The Drowned Grove | **track**: one long winding way, the way a snake went | **burrow** | **coil** |

`node tools/dungeons/test.js 60`: 180 floors per gate, none failed, all different. A full clear takes 10 to 12½ minutes, as before. Picture of all 21: tools/floors/shots/maps.png (tools/floors/maps.html).

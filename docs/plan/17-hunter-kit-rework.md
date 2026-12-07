# 17 · The hunter's kit: talents, skills, jobs and shadows

Written 2026-12-07 from the user's request. **A plan only. Nothing here is built.** The user builds it later.

**The user's words (2026-12-07):** "develop a plan for fixing these, making animations for the characters better for
their abilities if possible, and i want more talents, nothing talents reworked, and open all the talents up if
possible so players have more to choose from ... make sure every ability has its corresponding talent that gives it 2
alternatives. every boss, when broken, should teach a new ability. i was also thinking of the shadows that are
summoned give stat bonuses? which really helps you complete your builds ... make it more of an impact when the shadow
skills are used, and ... pair skills where the player and the shadow do something in conjuction with eachother like
interact and do stuff. (only boss shadows)"

What it fixes is the audit of the same day (section 1). Everything that is not in the user's words above is Claude's
proposal, and every name, number and move in the tables can be changed. Section 12 lists what needs the user's pick.

Rules from earlier that still hold: plain words and no flavor text; "light attack" and "heavy attack" in anything a
player reads; no spoilers in menus (a skill, socket or pair skill stays hidden until its boss is met and its part is
broken); every important system gets a first-time tip; each job has its own animation for every move; the blade stays
in sight from all 8 facings; moves end beside or behind a target, not inside it; attacks fill their warnings; clean
visuals with nothing that pops or strobes; every graded number has five values (Common to Marshal); job masters and
easy job switching stay scrapped. Read `sprite-library/DESIGN-PHILOSOPHY.md`, `GUIDE.md` sections 4, 5 and 8, and the
effect sheets in `sprite-library/vfx/` before any animation step.

---

## 1. What the audit found

| # | Problem | Fixed in |
|---|---|---|
| 1 | The Gloamblade's motes are only a picture: nothing in the fight reads them | 2.1 |
| 2 | The Mourncaller's grave threads do almost nothing, and the stand-in wraith was never built, so he is far weaker with no shadows out (3.4× against 7.5× on the four-light heavy attack) | 2.2 |
| 3 | Neither job has talents of its own | 5.7 |
| 4 | Level-up skills stop at level 7. Six planned skills were never built | 3.2 |
| 5 | Seven moves are "pass through a line, untouchable". Nothing guards, buffs or spends pips | 3.2, 4 |
| 6 | Only the four level skills have two versions. The nine boss skills have none | 4 |
| 7 | Vael, Rourke, Eschar, Chiyo and the Living Sheath teach no skill when broken | 3.3 |
| 8 | Only Blade and Phantom are open: 34 talents, all owned by about level 25 | 5 |
| 9 | Talents that do nothing on bosses (Launcher, Reaper's Reach, Maelstrom) or are plain small numbers (Keen, Whetted, Sunder) | 5.2 to 5.4 |
| 10 | Dashing clears pips unless you own Blade's top talent | 2.3 |
| 11 | Phantom pays only for perfect dodges. Counters have no talents | 5.3 |
| 12 | Six names clash between talents, skills and memories | 5.9 |
| 13 | Vital Chain may loop for free with Slipstream, Predator and the Moonlit Coat (untested) | 4.1 |

---

## 2. Base kit and job fixes

### 2.1 Gloamblade: motes that matter

- Every hit adds a mote, up to five (as now). Motes fade one at a time after 6 s without a hit.
- **A heavy attack spends every mote, and each one adds 8% to its damage** (40% at five). Skills do not spend motes.
- **At five motes he is Kindled:** the shadow climbs to his shoulder, and his light attacks reach 15% further. This is
  the look the plan in 07 already describes; now it means something.
- On screen: the motes on the sword are the gauge. Add a small row by the pips, and the damage shows in the heavy
  attack's tooltip.
- Skills that already "give a mote" (Umbral Rend's twist) now have a use.

### 2.2 Mourncaller: threads that matter, and the wraith

- **Threads do what 07 section 9.2 said.** Shadows go for a threaded enemy first and deal 20% more damage to it.
  When a shadow hits a threaded enemy, the hunter's next attack winds up 25% faster. A thread lasts 7 s (as now).
- **The grave wraith.** With no shadow standing, a pale wraith does the shadow's half of every Mourncaller move
  (Pass the Blade, Hand Off, Rise Beneath, Shepherd's Circle, Reaping Order). It has no health and can't be hit or
  targeted. It deals a fixed share of the hunter's attack: 0.9× for a normal strike. It appears only for the strike
  and fades.
- **Reaping Order pays for threads.** Each thread it uses up adds 0.8× attack to the strike on that enemy, by a shadow
  or the wraith. Against one boss with one thread and no shadows, the four-light heavy attack comes to about
  3.4 + 0.9 × 2 + 0.8 = 6× attack, close to the Gloamblade's 7.5× with no motes. With shadows out it passes it.
- **Check with bot fights before tuning further:** base hunter, Gloamblade and Mourncaller, each with no shadows, one
  boss shadow and a full squad, against Thole and Vorn. The three should land within about 10% of each other with no
  shadows.

### 2.3 Pips and dashing

- **Base rule for everyone: the first dash keeps your pips.** A second dash within 1.5 s clears them. Today any dash
  clears them unless you own Unbroken Chain.
- Unbroken Chain gets a new effect (5.2).

---

## 3. Skills

### 3.1 How many, and where they come from

25 skills in all. Four slots (five with Fifth Seal in Umbra).

- **10 level skills:** the four built ones and the six planned ones, at new levels so one arrives every few levels
  through C rank and beyond.
- **Gravecall**, from Arise.
- **14 boss skills:** one for each boss part that teaches (two for the twins and for Vorn).

### 3.2 Level skills

The six unbuilt ones keep their design from `02-combat-and-skills.md` section 7.1. Levels are moved down, since the
last built gate is level 18.

| Level | Skill | What it does | Why it is here |
|---|---|---|---|
| 1 | Umbral Rend | built | |
| 3 | Shade Step | built. **Change:** the decoy now deals a small hit when it fades (0.8×), so the plain skill is never "damage: none" | |
| 5 | Vital Thrust | built | |
| 7 | Cyclone Cut | built | |
| 9 | **Mirror Veil** | A 1.2 s stance. The next hit is negated and answered with a 3× cut. Grabs go through it | The first guard. Gives counters a home |
| 11 | **Dread Howl** | A pulse. Small enemies are stunned 2 s. A boss is marked: shadows deal 15% more to it for 8 s | The first buff, and the first skill that is about the army |
| 13 | **Skybreaker** | Leap to the cursor and slam: 4× in 150 units, strong on parts | Vertical movement, not another line |
| 15 | **Thousand Cuts** | A 1.4 s flurry in a cone, twelve small hits and a last cut. Gives four pips | The first skill that feeds the pips |
| 17 | **Ruler's Grasp** | Seize something loose (debris, a thrown weapon, a small enemy) and hurl it for 3.5×. Counters at range | The Solo Leveling move. Needs a thrown-object rule per arena |
| 20 | **Quicksilver** | 8 s: move and attack 30% faster, dash cooldown halved | The long-cooldown burst |

Renames because of clashes are in 5.9.

### 3.3 Every boss teaches a skill when broken

Built already: Alpha Lunge (Ashfang, fang), Toll (Bell Warden, bell), Web Trap (Matron Silk, spinnerets), Outcry
(Thole, shoulder), Headsman (Hale, haft), Gallows Hook (Hollow, hook), Moonline (Vorn, sword tip), Four Swords (Vorn,
back arm).

New, each taken from a move that boss already does. **The user picks or replaces these; they are placeholders in the
boss's own style, not new boss ideas.**

| Boss | Part to break | Skill | What it does | With its shadow out |
|---|---|---|---|---|
| Vael | Gauntlet | **Oathless Draw** (already planned in 02) | A draw-cut down a line, 4×. Pressed within 0.15 s of an incoming hit, it counters for 6× | Vael draws from the far end of the line |
| Rourke | Either gun | **Dead Aim** | The shadow hand becomes a pistol: three aimed shots at range, 1.3× each, the third knocks back. The first true ranged skill that is fast | (Rourke has no shadow. See section 12) |
| Eschar | Crystal | **Blood Wing** | One wing of shade opens and sweeps a wide arc in front, 3.5×, then carries him back a short way. Heals 3% for each enemy hit, 8% at most | (Eschar has no shadow. See section 12) |
| Chiyo | Sword guard | **Sheathe** | He sheathes. For up to 2 s the next press draws: one cut, 2.5× to 5.5× by how long it was held. A perfect dodge while sheathed makes it the full cut at once. Follows the user's rule that she sheathes after her moves | Chiyo draws with him from the other side |
| The Living Sheath | Tail | **Millstone** (the user's move) | A turning ring of coils round him for 2.5 s: six hits of 0.7×, and thrown things that touch it are knocked away | The serpent coils the same ring, wider |

Rourke's and Eschar's skills are locked in exams like everything else that is. Each new skill needs its own sound,
its own effect from the vfx sheets, and both jobs' animations from the start.

### 3.4 Boss skills as real joint attacks

Each boss skill already does more when that boss's shadow is out. That stays, and it becomes the link to pair skills
(section 9): using a boss skill with its shadow out adds to the Pair gauge.

---

## 4. Two versions for every skill

**Rule (the user's):** every skill has one talent that opens two other versions of it. The second version changes how
the skill works; it never only makes the numbers bigger. The talent costs one point, opens both, and the player
switches between plain, A and B for free in the hub.

Where the talents sit: section 5.8 (a Skills tab).

### 4.1 Built skills with versions already

| Skill | A | B | Change |
|---|---|---|---|
| Umbral Rend | Twin Rend | Rend Step | none |
| Shade Step | Burst Decoy | Twin Step | **Twin Step** keeps a decoy on the second charge only. Today it removes the one thing that makes the skill different from a dash |
| Vital Thrust | Vital Chain | Impale | **Vital Chain** can reset at most twice in 6 s, so it can't loop for free |
| Cyclone Cut | Maelstrom | Rising Cyclone | **Maelstrom** also adds 1 Stagger a hit to large enemies and bosses, so it does something in a boss fight |

### 4.2 The six planned level skills

Their versions are already in 02 section 7.1 and stay as written: Dread Howl (Rally, Terror), Skybreaker (Fissure,
Grounder), Ruler's Grasp (Orbit, Reel), Thousand Cuts (Advancing Storm, Final Verse), Mirror Veil (Long Veil, Veil
Break), Quicksilver (Overdrive, Slipstream). Rally and Slipstream need new names (5.9).

### 4.3 Gravecall and the boss skills (all new, proposals)

| Skill | A | B |
|---|---|---|
| Gravecall | **Last Stand**: only four rise, but they are large, last 16 s and taunt | **Pyre**: they rise for 4 s, then each bursts for 2× in 120 units |
| Alpha Lunge | **Double Back**: press again within 1 s to lunge back the same way | **Pounce**: it stops on the first large enemy or boss and mauls it three times, strong on parts |
| Toll | **Second Toll**: a second ring follows 0.8 s later at half strength | **Stilled Bell**: no ring. Everything within 200 units is slowed 40% for 4 s, attacks and all; bosses 15% |
| Web Trap | **Tripwire**: a line between you and the cursor instead of a circle; what crosses it falls | **Cocoon**: it catches one enemy only. Small ones are held 4 s; your next heavy attack on it deals 60% more |
| Outcry | **Walking Beam**: half the width, but you can walk slowly while it sweeps | **Burst**: no sweep. Everything gathered goes out at once in a short cone, 6×, knocks down |
| Headsman | **Stay the Blade**: hold it raised as long as you like; released within 0.2 s of an incoming hit, it counters | **Quartering**: three shorter cleaves in a fan instead of one long one |
| Gallows Hook | **Hang**: a small enemy is hung in the air for 2 s; a boss takes Stagger each second the line holds | **Swing**: the hook catches the floor at the cursor and swings you round in an arc, cutting as you go |
| Moonline | **Return**: you come back along the line 0.6 s later, cutting again | **Eclipse Line**: no travel. The cut goes down the line alone, and you stay where you are |
| Four Swords | **Orbit**: the four swords stay and circle you for 5 s, each cutting what it touches once a second | **Volley**: the four fly out one after another at the cursor |
| Oathless Draw | **Second Oath**: a counter resets it | **Long Draw**: twice as far and through everything, but no counter |
| Dead Aim | **Fan**: six shots across a cone | **One Round**: one charged shot that pierces and wears down the part it hits |
| Blood Wing | **Both Wings**: a full circle, no step back | **Feathers**: the wing throws a spread of feathers that stick; they burst when you hit that enemy with a heavy attack |
| Sheathe | **Blossom**: the draw leaves a cut hanging in the air that strikes again 0.8 s later | **Standing Sheath**: hits on you while sheathed are halved, and each one adds to the draw |
| Millstone | **Grind**: it follows the cursor slowly instead of staying on you | **Throw**: it ends by flinging the ring outward as one wide cut |

25 skills, 50 versions.

---

## 5. The Throne: every tree open

### 5.1 Shape

Tabs after this plan: **Blade, Phantom, Sovereign, Umbra, Vessel, Path, Skills, Sockets**, and the short lines.

- **The skill sockets leave the five branches** and move to the Skills tab (5.8). Each branch gets three new talents
  in their place, so a branch is twelve real talents: ten normal, one notable and one top talent.
- Ring rule stays: 0, 2, 4, 6 and 8 points in a branch open its rows.
- Points stay as they are: one a level, one for each boss with all its challenges done. With about 120 talents and
  about 25 to 30 points at the end of C rank, a player can finish roughly two branches, or spread wide. That is the
  choice the user asked for.
- Resets stay free in the hub. Moving sockets out of the branches changes rings, so this version resets everyone's
  talents once and hands the points back, with a line on the changelog.

### 5.2 Blade (light and heavy attacks)

| Talent | Now | Change |
|---|---|---|
| Whetted | +8% light attack damage | **Honed**: every third light attack in a row on the same enemy deals 30% more |
| Moving Edge | keep | |
| Launcher | nothing on bosses | Keep the launch for small and armoured enemies. **On a boss, Rising Fang (and each job's launcher) adds double Stagger** |
| Rolling Edge | keep | |
| Fifth Strike | keep | |
| Aftercut | keep | |
| Reaper's Reach | only on a kill | **Also on a part break and on staggering a boss:** the crescent flies on from the boss |
| Heavy Rhythm | keep | |
| Unbroken Chain (top) | dashing keeps pips | That is now a base rule (2.3). New: **pips never fade in a fight, and at full pips your light attacks keep hitting as the last light of the chain** until you spend them |
| new: **Charged Edge** | | Hold the heavy attack up to 0.8 s for up to 40% more damage and Stagger. Already promised for C rank in 02 section 11 |
| new: **Cross Cut** | | A light attack pressed just as a heavy attack lands (0.15 s) comes out at once as a crossing cut for 1.5× |
| new: **Whetstone Turn** | | A heavy attack with no pips, used right after a dash, fills two pips |

### 5.3 Phantom (dodging, position, crits, and now counters)

| Talent | Now | Change |
|---|---|---|
| Keen | +6% crit from behind | **Flank**: hits from the side count as from behind for crits (not for the damage bonus) |
| Slipstream, Ghost Walk, Twin Riposte, Blink Strike, Predator | keep | |
| Second Wind | +1 dash charge, same as a memory | **Late Step**: a dash that is hit in its last 0.1 s gives the charge back and half the perfect-dodge rewards. Helps players who are close but not perfect |
| Deadly Tempo | keep | **Counters add to it too** |
| Afterimage (top) | keep | |
| new: **Answer** | | A counter gives a pip and makes your next heavy attack 25% faster |
| new: **Read** | | After you counter a move, that same move's counter window is 0.1 s longer for the rest of the fight |
| new: **Backstep** | | Dashing straight away from an enemy is a short hop with a cut (0.8×) that keeps you facing it |

### 5.4 Sovereign (the army). Opens with section 6 to 9

| Talent | Change from the plan in 02 |
|---|---|
| Deep Roster I, II, III | **Too plain as three nodes.** Keep one as "+1 Command". Replace the other two below |
| Shared Fury, Formations, Rearise, Shadow Exchange | keep |
| First Command (notable) | keep |
| Legion (top) | keep: +2 Command |
| new: **Kinship** | Aspects (section 6) from your lead are half again as strong |
| new: **Second Aspect** | The Aspect of one boss shadow that is owned but not out also counts, at half |
| new: **Standing Order** | A shadow you point at an enemy keeps to it until it dies, and deals 15% more to it |
| new: **Quick Call** | The Pair gauge (section 9) fills 30% faster |
| new: **Encore** | After a pair skill, your lead's signature costs no Authority for 6 s |

### 5.5 Umbra (skills and mana)

Keep Overflow, Echo Cast, Sigil, Spell Chain, Umbral Blade, Chain Burn, Fifth Seal (notable), Blood Price (top).

| Talent | Change |
|---|---|
| Deep Well | +20 mana is plain. **Deep Well**: mana comes back twice as fast while you are not attacking |
| new: **Twin Versions** | Pick one skill: it uses both its A and B versions at once where they can combine (a list says which pairs can) |
| new: **Cold Cast** | A skill used within 0.5 s of a perfect dodge or a counter costs half |
| new: **Long Shadow** | Skills that travel (Rend, Moonline, Lunge, Draw) reach 25% further |

### 5.6 Vessel (survival, risk, items)

Keep Devour, Stoneblood, Field Alchemy, Break Charges, Berserk (notable), Lone Monarch (top).

| Talent | Change |
|---|---|
| Hardy | +8% health is plain. **Hardy**: the first hit of each room or boss phase deals half |
| Rally | keep, rename (5.9) |
| Iron Will | Clashes with the Warden's bond. **Iron Will**: once a fight, a killing blow leaves you at 1 health **and knocks back everything near you**; the Warden's bond stays the one that heals |
| Lone Monarch | Must be weighed against Aspects (section 6): with no shadows out it also gives **one Aspect of your choice at full strength** |
| new: **Thick Blood** | Bleeds, burns and poisons on you last half as long |
| new: **Stand Fast** | The two Sure Footing talents move here as one talent |
| new: **Grit** | While STEADY, you also take 25% less damage |

### 5.7 Path (one small tree for each job). New

Only the tree for the job you walk is shown. Changing job (400 salt, as now) keeps the points and swaps the tree
node for node. Eight talents each, rows at 0, 2, 4 and 6 points.

**Gloamblade**

| Row | Talent | What it does |
|---|---|---|
| 0 | Banked Fire | Motes fade twice as slowly |
| 0 | Long Arm | Grasp (the second light attack) drags large enemies too, a short way, and pulls you toward a boss |
| 2 | Black Fire | A heavy attack that spends 3 motes or more leaves fire on the floor for 3 s |
| 2 | The Arm Answers | The free hit on a perfect dodge (already built) also happens on a counter |
| 4 | Kindled Edge | While Kindled, light attacks add two motes' worth of fire damage to each hit |
| 4 | Sixth Mote | A sixth mote. At six, the next heavy attack can't be interrupted |
| 6 | Gloam Tide | Gloam Rising and Eclipse pull small enemies in before they throw them |
| 6 | **Black Sun** (top) | Spending five motes or more starts 5 s where every hit adds two motes |

**Mourncaller**

| Row | Talent | What it does |
|---|---|---|
| 0 | Long Thread | Threads last 12 s, and skills thread too |
| 0 | Kept Wraith | With no shadow standing, the wraith also strikes with every fourth light attack |
| 2 | Tug | Return (the second light attack) pulls threaded enemies from twice as far |
| 2 | Shared Breath | When a shadow hits a threaded enemy, you also gain 2 mana |
| 4 | Pallbearers | Reaping Order sends the wraith as well as your shadows |
| 4 | Knot | An enemy threaded three times is knotted: it is held for 1 s (a boss takes 8 Stagger), once every 8 s |
| 6 | Mourning | When a shadow falls, your attacks are 20% faster for 6 s |
| 6 | **Cortege** (top) | Your shadows never stand further than 300 units from you, and their hits on threaded enemies fill your pips |

### 5.8 Skills (the versions). New tab

- One talent for each skill: 25 in all. One point each.
- The tab is a ring or grid in the order skills are learned. A skill's talent is hidden until you own the skill
  (the rule from v0.43.3), and a boss skill's until its boss is met.
- No row rule here: any of them can be taken as soon as the skill is owned.

### 5.9 Lines, sockets and names

- **Sunder** stays a line, but one talent instead of three: "Hits on a part wear it down 50% faster, and a broken
  part stays broken longer". The other two points come back.
- **Footing** moves into Vessel (5.6).
- **Shadow sockets** (the ring) stay as built. Rourke and Eschar have no shadow, so no socket.
- **Renames**, so no two things share a name:

| Clash | Rename |
|---|---|
| Afterimage (talent and memory) | memory becomes Trailing Shade |
| Second Wind (talent and memory) | talent becomes Late Step (5.3) |
| Thousand Cuts (skill and memory) | memory becomes Tailor's Cuts |
| Quicksilver (skill and memory) | memory becomes Courier's Legs |
| Rally (talent, memory, Dread Howl version) | talent becomes Blood Back; the version becomes Call Out |
| Maelstrom (Cyclone version and the katana's heavy attack) | version becomes Whirl (Undertow is kept for a later boss's socket) |
| Slipstream (talent and Quicksilver version) | version becomes Clean Run |

---

## 6. Shadows give stats (Aspects)

**The user's idea:** summoned shadows give stat bonuses, so the squad helps finish a build.

- **Every shadow that is out gives an Aspect:** a bonus to one or two things. It counts from the moment the shadow is
  in the squad, and **it stays when the shadow falls**, so losing a shadow in a fight doesn't also weaken the hunter.
- **Boss shadows give a large Aspect that grows with grade. Small shadows give a small fixed one for each type**
  (not each body), so a squad of small shadows is wide and a boss shadow is deep.
- The lead's Aspect counts double. This makes the choice of lead matter for more than the bond.
- Shown on the squad screen, the status panel (in violet, beside each stat) and the hunter card.
- Not in exams, like bonds.

**Boss shadows** (Common, Elite, Knight, Commander, Marshal):

| Shadow | Aspect | Values |
|---|---|---|
| Ashfang | Agility | +3, 4, 5, 7, 9 |
| Bell Warden | Vitality | +3, 4, 5, 7, 9 |
| Matron Silk | Intellect | +3, 4, 5, 7, 9 |
| Vael | Counter damage | +8, 10, 12, 16, 20% |
| Thole | Strength | +3, 4, 5, 7, 9 |
| Chiyo | Crit damage | +8, 10, 12, 16, 20% |
| The Living Sheath | Health won back by heavy attacks | 1, 1.2, 1.5, 2, 2.5% |
| Hale | Stagger dealt | +6, 8, 10, 13, 16% |
| Hollow | Skill cooldowns | 4, 5, 6, 8, 10% shorter |
| Vorn | Heavy attack damage | +5, 6, 8, 10, 12% |

**Small shadows** (one fixed bonus per type that is out): +1 to one stat or a small percentage, grouped by gate so a
gate's squad has a theme. For example the kennel's two give Agility and Vitality, the chapel's give Intellect and
mana, the Long Stair's give Strength and part damage. The full table is a build step.

Balance: a full squad with a boss lead should be worth about four levels of stat points (12 points). Lone Monarch
gets one Aspect of the player's choice (5.6) so a no-shadow build is not left behind.

---

## 7. More impact when a shadow uses its signature

Today a signature is an order from the wheel and the shadow does a bigger version of a move. Make it an event,
without stopping the fight:

1. **The call.** The hunter does a short command pose of his own (each job has one: the Gloamblade's shadow arm
   thrown forward, the Mourncaller's scythe raised). 0.25 s, can be done while moving, never locks the player.
2. **The shadow answers.** It flares to 1.2 times its size for the move, its eyes and edge lights go bright, and its
   name appears small above it in its grade's colour ("ASHFANG: PACK HOWL").
3. **The world gives way for a moment.** The room dims by a fifth for 0.4 s with the shadow lit. A soft dim, no flash.
4. **Weight on the hit.** A short hit-stop (0.06 s), a camera push toward the hit, a floor mark that stays (a crater,
   a scorch, a web), and the damage total in large violet numbers.
5. **Its own sound.** A low call when ordered, and each boss shadow's signature takes the sound of the boss's real
   move.
6. **Boss shadows only:** a one-line portrait strip slides in at the screen edge for 0.5 s (the shadow's face from
   its sprite). Options has the existing CUTSCENES full / sped-up choice; sped-up turns the strip and the dim off.

The damage does not change. If it needs to, change the numbers separately after bot fights.

---

## 8. Better animations for the hunter's skills

Method first, because the guide's lesson is that this is where other passes failed:

1. Film every skill for the base hunter, the Gloamblade and the Mourncaller from all 8 facings
   (`tools/jobs/film.html`, the skgifs scripts). Score each against the checklist in `sprite-library/GUIDE.md`
   sections 4, 5 and 12: a clear wind-up pose, a clear strike pose, a follow-through, the body moving as one, the
   weapon in sight, feet that step, and an effect that matches the reach.
2. Show the user the weakest five before redoing any.
3. Redo them one at a time, each shown side by side with the old one, as Cyclone Cut was.

Known weak spots from the code, before any filming:

| Skill | What is thin now | Plan |
|---|---|---|
| Web Trap | Both jobs reuse the base hunter's pose | Gloamblade: the arm unravels and is thrown underhand. Mourncaller: threads gathered on the blade and flicked off its tip |
| Gravecall | Both jobs reuse the base pose | Gloamblade: the shadow fist driven into the floor, fire running out to each body. Mourncaller: the scythe's butt struck on the floor twice, threads rising to each body |
| Shade Step | No strike at all | The decoy's fading hit (3.2) gets a real swing for each job |
| Toll (Gloamblade) | Reuses Rising Gloam's poses | Its own: both hands on the fist, a deeper crouch, the ring leaving from the knuckles |
| Vital Thrust (Mourncaller) | Reuses a heavy attack's strike poses | Its own hook-and-drag with a step through |
| Outcry | He stands still for 1.4 s | A gather that builds (the coat and hair pulled toward the hand), a braced lean back against the beam, feet sliding a little |
| Headsman, Gallows Hook, Moonline, Four Swords | Newest, least checked | Film first; fix what the checklist finds |

Every new skill in 3.2 and 3.3 is animated for all three looks from the start, with a wind-up that tells the player
when the hit lands.

---

## 9. Pair skills (boss shadows only)

**The user's idea:** the hunter and a boss shadow do one move together, touching and working off each other.

### 9.1 How it works

- **One pair skill for each boss shadow.** It belongs to the shadow, not to a skill slot.
- **The Pair gauge.** It fills from things done together: a hit by you and a hit by that shadow on the same enemy
  within 1 s, a boss skill used with its shadow out (3.4), a signature. About one pair skill every 40 to 50 s of
  fighting. It is a thin bar under the Authority gauge, in the shadow's colour.
- **The key (user's pick, 2026-12-07: own key, own meter).** A key of its own, rebindable in Options, used while the
  gauge is full and the lead boss shadow is standing. Only the lead's pair skill is used, so the lead matters again.
- **During it** the hunter can't be hurt, the shadow can't be hurt, and the fight does not pause. 1.2 to 2 s long.
- **They must really interact:** one of them lifts, throws, catches, strikes off or passes something to the other.
  Two attacks side by side do not count.
- Not in exams. With the twins, the pair skill needs either brother; with both out it gets its bigger form.
- Each one is animated for the base hunter and both jobs, and uses the impact rules from section 7.
- Grade raises its damage (five values). Hidden in menus until that shadow is owned.

### 9.2 The ten (the user's picks, 2026-12-07)

Rourke and Eschar stay without pair skills (they have no shadows).

| Shadow | Pair skill | What they do together |
|---|---|---|
| Ashfang | **Run Down** | He leaps onto the wolf's back as it lunges; they tear down a long lane, he cuts to both sides, and he vaults off its shoulders into a falling heavy attack at the end. **Built first and shown before the other nine** |
| Bell Warden | **Bell Swing** | He grabs the bell and the Warden swings him round in a wide circle; the bell and his blade hit everything in the ring |
| Matron Silk | **Cocoon Cut** | She wraps the target in silk and lifts it; he cuts the cocoon open in one big slash; what falls out is stunned. On a boss (the user's ask): it picks the boss first, cancels its current pattern and holds it in place for about 2 s (never during a mechanic) |
| Vael | **Crossed Oath** | Back to back, they draw at once and pass through the target from both sides; after the dash a maelstrom of shadow blades spins where they crossed (many small hits, the user's ask); they sheathe and the X opens |
| Thole | **Mirror Outcry** or **Father and Son** (both built; the user picked Father and Son, ?tholepair=mirror plays the other) | Thole's shadow goes into his corrupted form for both and fires his Outcry the phase-2 way. Mirror: he stands behind on the hunter's line and fires into his back; it goes on out of the blade on the same line. Father and Son (the user's idea): they blink to each other's sides with afterimages, charge together, and fire side by side; the two beams meet and go on as one |
| Chiyo | **Cross Draw** (the user's sketch, replaces Draw Relay) | He and Chiyo start level with the target on opposite sides and dash across it through each other; they sheathe together, and on the click ten cuts open on it, holding a boss in place |
| The Living Sheath | **Shed Blade** (the user's design) | The serpent tosses its sword to him. He cuts three slashes with it and ends with a giant shadow-flame crescent wave; then the sword comes apart into shadow and flows back to the snake |
| Hale | **Long Swing** (the user's team move) | Hale swings the hunter round on the axe's rope in a wide ring, and lets him go into a cleave |
| Hollow | **Short Drop** | Hollow hooks the target and hauls it into the air; the hunter cuts it on the way up and Hollow drops it on the way down. With Hale out too, Hale's axe is waiting |
| Vorn | **Twin Fall** (the user's design, replaces Moon Toss) | They stand back to back with both swords raised high, then both turn as they bring them down, so the two swords land side by side and throw one giant shockwave forward (user's pick of three readings, 2026-12-07) |

---

## 10. Build order

Each step is one version, small enough to play and judge alone. Every step: run `bash tools/check.sh`, add a
CHANGES entry, add first-time tips for anything new, and check all 8 facings for new moves.

| Step | What | Why this order |
|---|---|---|
| 1 | Bot fights for the three looks with and without shadows; write the numbers down | A baseline to tune against |
| 2 | Section 2: motes, threads, the wraith, the dash rule | The jobs' own mechanics. Smallest work, biggest change in feel |
| 3 | The Throne's new shape: Skills tab, sockets moved, one free reset, renames (5.1, 5.8, 5.9) | Everything after needs the tabs |
| 4 | Blade and Phantom reworks and their six new talents (5.2, 5.3) | Fixes the two open trees **Done as v0.81.0 "Honed"** (the six new talents came in v0.80.0; checked by tools/step4-test.html) |
| 5 | Versions for the nine built boss skills and Gravecall, and the three fixes in 4.1 | "Every ability has its talent" for what exists **Done as v0.82.0 "Second Thoughts"** (jobs/versions.js; checked by tools/step5-test.html, ?freeze for steady numbers). Not done: each job's own animation for the new versions (they reuse the plain skill's poses) |
| 6 | Path trees for both jobs (5.7) | Needs step 2 |
| 7 | Animation filming and the first redo batch (section 8) | Before adding more moves to animate |
| 8 | The five missing boss skills with their versions (3.3) | One boss per version if they run long **Built as v0.88.0 "Five Skills"** (data/bossskills.js, jobs/bossskills.js; checked by tools/bossskills-test.html, &learn=vael\|rourke\|eschar\|chiyo\|serpent; the Throne's Skills tree has two pages) |
| 9 | Level skills: Mirror Veil and Dread Howl, then Skybreaker and Thousand Cuts, then Ruler's Grasp and Quicksilver | Three versions **First part built as v0.89.0 "Veil and Howl"** (data/levelskills.js, jobs/levelskills.js; checked by tools/levelskills-test.html &job=gloam\|mourn). Mirror Veil at level 9 and Dread Howl at level 11, both versions each (Rally renamed Call Out). The Throne's Skills tree: level skills on the left page, boss skills on the right. The hub's skill list scrolls. **Second and last parts built as v0.90.0 "The Last Four"** (jobs/levelskills2.js; tools/levelskills2-test.html): Skybreaker at level 13 (Fissure, Grounder: Grounder reaches enemies up to 320 units off the floor and knocks small ones down, since no boss flies yet) and Thousand Cuts at level 15 (Advancing Storm, Final Verse: the last cut deals 3.5x and counts as a counter on a blue flash), Ruler's Grasp at level 17 (jobs/levelskills3.js, tools/levelskills3-test.html: a small enemy near the cursor or a stone from the floor; Orbit renamed Debris Shield since Four Swords has an Orbit; Reel) and Quicksilver at level 20 (Overdrive; Slipstream renamed Clean Run). **Next (user, 2026-12-07):** new heavy attacks for L-H, L-L-H and L-L-L-H at other levels, picked old or new per string in the Throne, as well as these skills; L-L-L-L-H stays the weapon's. One is the user's: the Gloamblade stands still, holds out his shadow hand, it slowly pulls enemies in, then explodes **Built as v0.91.0 "Black Star"** (jobs/heavies.js; tools/heavies-test.html &job=gloam\|mourn): per path at levels 12, 16 and 19, picked on the Path tab (free). Gloamblade: Night Lance (L-H, counters), Dusk Cleave (L-L-H), Black Star (L-L-L-H, the user's: 1.3 s hand out, the star in his palm, pulls small ones within 300, bursts 7.5x in 170). Mourncaller: Grave Snare (L-H, counters, holds small ones 1.4 s), Procession (L-L-H), Last Rites (L-L-L-H, three rings, the last uses up threads) |
| 10 | Vessel, then Umbra (5.5, 5.6) | Umbra needs most of the skills to exist **Built as v0.92.0 "Umbra and Vessel"** (jobs/umbra-vessel.js, numbers UV in data/talents.js; tools/umbra-vessel-test.html). Both trees open with 12 talents each. Changes from 5.5 and 5.6: Thick Blood became **Scar Tissue** (20% less damage for 3 s after a hit), since the hunter has almost no bleeds or burns on him; Stand Fast's place went to **Last Gasp** (potions heal 2x below 25% health); Break Charges is now "heavy attacks of 4 pips or more wear parts 2x as fast"; Field Alchemy heals shadows near you instead of throwing the potion. Twin Versions works for seven skills (TWINABLE: Rend, Shade Step, Vital Thrust, Cyclone Cut, Thousand Cuts, Quicksilver, Sheathe) with a BOTH button under the socket. Fifth Seal adds Skill 5 on V. Lone Monarch's Aspect of choice added in v0.93.2 (picked with arrows on the talent's card; the best grade owned of that boss shadow, not doubled, only with no shadows deployed) |
| 11 | Aspects (section 6) | Before Sovereign, which builds on them **Built as v0.85.0 "Aspects"** (shadows/aspects.js; small-shadow table there; checked by tools/aspects-test.html). Lone Monarch's Aspect of choice and Aspects on the hunter card added in v0.93.2 |
| 12 | Signature impact (section 7) | Sets the staging pair skills reuse **Built as v0.87.0 "Answered"** (shadows/sigfx.js; tools/sigfx-test.html, ?poses for the three call poses in 8 facings). The aura is a violet floor glow and bright eyes, not a 1.2× body (scaling pixel art blurs it); the dim and the strip are always on |
| 13 | Pair skills: the gauge and Ashfang's first, shown to the user before the other nine | The biggest animation job; get one right first |
| 14 | Sovereign (5.4) | Last, since it needs Aspects and pair skills **Built as v0.93.0 "Sovereign"** (jobs/sovereign.js, numbers SV in data/talents.js, Command with talents is cmdOf in data/data.js; tools/sovereign-test.html). 12 talents. Changes from 5.4: Formations was never designed, so its place went to **Close Ranks** (+20% damage from shadows within 260 units); Shadow Exchange is a Command tap while it cools down (swap with the lead, every 8 s), not a wheel option; Second Aspect takes the best-graded boss shadow not deployed (no picker) |
| 15 | Bot fights again, tune, and a tutorial pass | **Started in v0.93.1**: tips the first time Umbra, Vessel and Sovereign are opened and the first time a skill is on the fifth key; the potion tip finds its slot with five keys. Bot numbers in 11c. **v0.93.2**: Blood Price tuned (see 11c), Lone Monarch's Aspect, Aspects on the hunter card |

About 20 to 25 versions in all.

---

## 11. Checks

- `tools/talents.html` must be updated in step 3: it checks each branch's exact mix of talents.
- The quick check already tests every talent's text at every grade; add the same for skill versions and Aspects.
- A test page for pair skills that plays each one with each look, like `tools/twins/verify.html`.
- Save migration: talents reset once (step 3); `muts` gains entries for new skills; a new `pair` gauge is never saved.
- Bot fights after steps 2, 6, 11 and 14. The three looks stay within about 10% of each other with no shadows.

---

## 11b. Step 1 baseline (2026-12-07)

`tools/duel.html?step&god&dps&gate=stair|moon&lvl=18&time=90&job=base|gloam|mourn&shadows=...&grade=2`, two seeds
each. Boss damage a second, hunter + shadows (squad = thole, 2 oathblade, 2 fangling, imp). Numbers are the mean of
the two seeds.

| Boss | Shadows | Base | Gloamblade | Mourncaller |
|---|---|---|---|---|
| Thole | none | 386 | 432 | 321 |
| Thole | Thole | 445 | 458 | 395 |
| Thole | squad | 499 | 468 | 402 |
| Vorn | none | 413 | 452 | 358 |
| Vorn | Thole | 469 | 495 | 341 |
| Vorn | squad | 576 | 515 | 499 |

What it says: with no shadows, the Gloamblade is about 10% above base and the Mourncaller about 15% below, the
opposite of the 10% band the plan wants. Shadows add only 40 to 100 a second whatever the job, so the Mourncaller
gets nothing extra from them: threads do not work (as the audit found). One Gloamblade run against Thole stopped at
43 s with Thole stuck in `recover` (seed 1); this needs looking at apart from this plan.
Also found and fixed: the Gloamblade's Shade Step decoy crashed any boss fight (code from the film forced the nearest
enemy to lunge at it; bosses have no lunge).

## 11c. Step 15 bot check of the new trees (2026-12-08)

Same tool as 11b (`tools/duel.html?step&god&dps&lvl=18&time=90`), boss damage a second, seeds 1-2 (1-3 with &wild).
Umbra set: well, overflow, long, echo, sigil, cold, chainSp, ublade, burn (9 points). Sovereign: all but Shadow Exchange
(11 points). Squad as in 11b.

| Boss, path | none | Umbra | squad | squad + Sovereign |
|---|---|---|---|---|
| Thole, Gloamblade | 415 | 430 | 493 | 535 |
| Thole, Mourncaller | 431 | 417 | 505 | 584 |
| Vorn, Gloamblade | 468 | 459 | 595 | 561 |
| Vorn, Mourncaller | 430 | 438 | 620 | 674 |

With &wild (skills used as often as they are ready): Gloamblade 323 to 400 (Thole) and 350 to 410 (Vorn) with Umbra;
Mourncaller 336 to 344 and 318 to 360. What it says: Sovereign adds about 10% with a squad, Umbra about 15% for a
skill-heavy player and nothing for one who rarely casts, which is what the trees are for. Blood Price read lower but
the seeds spread too far (218 to 377 on one fight) to tell from three runs; the bot may also play safer as its health
drops. Nothing tuned from this yet.

**v0.93.2 Blood Price:** twelve seeds, Gloamblade, Thole, &wild. The mana a skill would have cost wasn't counted, so
Umbral Blade never filled under Blood Price; fixed. Then health 0.5 to 0.4 a point of mana, heal 10% to 20% of skill
damage. Seeds 7-12: Umbra 377 against Umbra with Blood Price 379 (it was about 313 against 395 on seeds 1-6 before).
With &god the only health he loses is the price, so a real fight makes it riskier; that is the keystone's trade.

## 12. What the user needs to pick

**Answered 2026-12-07:**

- Pick 3: **Aspects stay** when a shadow falls.
- Pick 4: **Each version talent costs one point.**
- Pick 5: **One free reset** when the tree changes shape.
- Pick 6: **Not as written.** The user wants a general tree of mixed bonuses instead. Its working name is **Tempering**
  (rename freely). It takes Sunder (as the one talent in 5.9), the two Footing talents (not moved into Vessel, so
  Vessel's **Stand Fast** is replaced by another talent) and other small bonuses that fit no branch. It gets its own
  tab, with the same ring rule as the others. Its talent list is still to be written (do it in build step 3).

Still open: 1, 2, 7, 8.

1. **The five new boss skills (3.3) and the ten pair skills (9.2).** These are Claude's placeholders built from each
   boss's own moves. Replace any of them.
2. **Rourke and Eschar have no shadows**, so they get a skill but no Aspect, socket or pair skill. Leave it so, or
   make them raisable?
3. **Aspects stay when a shadow falls** (Claude's choice, so a death doesn't punish twice). Or should they drop
   until it re-forms?
4. **Each skill version talent costs a point** (25 points for all of them). Or should a version open free when the
   skill is used enough, leaving points for the branches?
5. **One free reset of all talents** when the tree changes shape. Fine?
6. **Sunder becomes one talent** and Footing folds into Vessel. Fine?
7. **Pair skill key:** hold F and press the heavy attack, or a key of its own?
8. **Level skill levels** (9, 11, 13, 15, 17, 20) and which of the six come first.

# 02 · Combat, skills, shadows and the talent tree

This file is the full design of everything the player does. Numbers are starting values for tuning,
not promises. Read `00-README.md` first for the rules that apply to every file.

Terms used throughout:

- **Pip**: one lit diamond of the light chain. The chain count decides which smash finisher comes out.
- **What players read (the user's decision, 2026-12-01: "make sure it isnt confusing!"):** always "light
  attack" and "heavy attack". Never "lights", "heavies", "smash" or "finisher" alone. A light attack
  *fills a pip*, and big enemies are "large", not "heavy". These notes and the code still use the old words.
- **Wind-up / active / recovery**: the three parts of every attack. Damage happens in the active part.
- **Tag**: a property on an attack (`Stagger`, `Break`, `Counter`, `Back`, `Mobility`). Boss systems read tags.

---

## 1. Controls

| Input | Action |
|---|---|
| W A S D | Move |
| Mouse | Aim. The character's upper body faces the cursor |
| Left click (hold to repeat) | Light attack chain |
| Right click (hold to charge once unlocked) | Smash finisher, chosen by pip count |
| Space | Dash |
| Q E R T | Four equipped skills |
| F tap | Order all shadows to strike the enemy nearest the cursor |
| F hold | Slow time and open the signature wheel; release on a shadow to fire its signature |
| F hold near a soul or corpse | Arise |
| V | Monarch's Domain (ultimate) |
| X or mouse wheel | Swap weapon (once a second weapon is owned) |
| G | Cycle shadow formation (once unlocked) |
| 1 2 3 | Consumables |
| C / Esc | Status, talents, pause |

Tab is not used, so keyboard focus never leaves the game.

---

## 2. Movement and attacking together

The current build roots the player during every attack. That is the main cause of "you're stuck".
New rule: **the legs always belong to the player; the upper body belongs to the attack.**

| State | Move speed | Can re-aim? | Notes |
|---|---|---|---|
| Running | 300 px/s | yes | 0.08 s to full speed, 0.06 s to stop, so the body can lean into starts and stops |
| Light attack | 60% | until the active part starts | If no move key is held, the character takes a short step toward the aim instead |
| Smash wind-up | 35% | until the active part starts | |
| Smash active | 0% (about 0.1 s) | no | The commitment moment; this is what makes a finisher feel heavy |
| Smash recovery | 50% | yes | |
| Leap finishers (Gravebreaker, Skybreaker) | steered: the landing point follows the cursor until the apex | | Committed, cannot be dash-cancelled before landing |
| Skills | each skill lists its own multiplier | | |

**Step-in and soft magnetism.** With no move key held, a light attack steps 40 px toward the aim. If an
enemy is within 60 px beyond weapon reach and within 25° of the aim, the step stretches to reach it
(cap 140 px). With a move key held, the player's own movement replaces the step. This keeps hits
connecting without ever taking steering away.

**Turn rate.** During wind-up the upper body tracks the cursor at up to 720° per second; from the
active part on, the attack direction is locked.

**Cancel rules.**

| From | Into dash | Into next light | Into smash | Into skill | Into weapon swap |
|---|---|---|---|---|---|
| Light wind-up | yes | no | no | no | no |
| Light active | yes | no | yes | no | no |
| Light recovery | yes | yes (chain window) | yes | yes | yes (swap attack) |
| Smash wind-up | yes | no | no | no | no |
| Smash recovery | yes | after 60% | no | after 60% | after 60% |
| Leap before landing | no | no | no | no | no |

- Input buffer: 0.25 s. Holding left click repeats the chain, which matters for a game meant to be ground.
- Chain window: opens when a light's active part ends and stays open 0.35 s after its recovery ends.
  After that the pips decay one at a time every 0.25 s (they do not vanish at once).

**Dash.** 0.18 s, 170 px, in the move direction (or toward the cursor with no move key). Invulnerable
for the first 0.22 s. Cooldown 0.6 s. A dash resets pips to zero unless it was a perfect dodge.

**Perfect dodge.** An attack that would have landed in the first 0.14 s of a dash. Effects: time slows
to 25% for enemies for 0.75 s, pips are kept, +10 mana, +15 Authority, and **Shadow Step** is armed
(see section 4).

---

## 3. Weapons

Two weapons can be equipped; one is in hand. Each has its own chain, its own smash table and one quirk.
All three share the same four pips so the HUD never changes shape.

### 3.1 Longsword (starter): balanced, the teaching weapon

| Light | Wind / active / recover (ms) | Arc | Damage × ATK | Motion |
|---|---|---|---|---|
| L1 | 70 / 60 / 130 | 110° right-to-left | 1.0 | horizontal cut, shoulder leads |
| L2 | 70 / 60 / 130 | 110° left-to-right | 1.0 | backhand return, hips counter-rotate |
| L3 | 90 / 70 / 150 | 150° rising diagonal | 1.25 | step through, coat flares |
| L4 | 110 / 80 / 190 | 60° thrust, long reach | 1.6 | full-body lunge, off hand thrown back |

| Pips | Smash | Shape | Damage × ATK | Tags | Motion |
|---|---|---|---|---|---|
| 0 | Heavy Cut | 130° arc | 2.2 | Stagger 6 | two-handed overhead diagonal |
| 1 | Rising Fang | 200° upward sweep | 3.0 | Stagger 10, Counter | drops low, rips upward, launches small enemies |
| 2 | Crescent Reap | full 360° spin, moves 80 px | 3.6 | Stagger 12 | spin on the lead foot, blade trails a full ring |
| 3 | Gravebreaker | leap, 175 px circle | 5.5 | Stagger 16, Break | jump, blade overhead, slam; ground cracks |
| 4 | Gravebreaker (true) | leap, 205 px circle plus an outward ring | 7.5 | Stagger 22, Break | higher jump, a held beat at the apex, heavier slam |

Quirk, **Charged Edge** (unlocks at C-rank): hold right click to charge any finisher up to 0.6 s for
+50% damage, with no flinch from small hits while charging.

### 3.2 Twin Fangs (daggers, earned in the D-rank job trial): fast, positional

- Five lights (the fifth pip is drawn as a brighter fourth). Each is 70% of longsword damage and about 35% faster.
- Finishers are dashes that pass through the target and end behind it, so the next hits are back attacks.
- Quirk, **Flicker**: a dash loses only one pip instead of all of them.

| Pips | Smash | Shape | Damage × ATK | Tags |
|---|---|---|---|---|
| 0 | Gut Stab | short thrust | 1.8 | Back bonus doubled |
| 1 | Crosscut | X-slash, passes through | 2.6 | Stagger 8 |
| 2 | Shadow Lace | three quick dashes in a zigzag | 3.4 | Stagger 10 |
| 3 | Pounce | leap onto the target, rapid stabs, kick off backward | 4.8 | Stagger 14, Counter |
| 4 | Severance | long line dash through everything in the lane, delayed cuts land behind you | 6.8 | Stagger 20, Break |

### 3.3 Greatblade (earned from boss 7's gate): slow, armoured, counters

- Three lights, each 1.7× longsword damage and about 45% slower. Lights cannot be flinched.
- Every finisher carries the Counter tag.
- Quirk, **Momentum**: each swing that connects makes the next swing 12% faster, up to three stacks;
  missing or dashing drops one stack.

| Pips | Smash | Shape | Damage × ATK | Tags |
|---|---|---|---|---|
| 0 | Cleave | 160° arc | 2.8 | Stagger 10, Counter |
| 1 | Upheaval | ground-ripping line, 260 px | 4.0 | Stagger 16, Counter |
| 2 | Great Wheel | two full spins, moving | 5.2 | Stagger 20, Counter, Break |
| 3 | Titanfall | leap, 230 px circle, aftershock ring | 8.5 | Stagger 30, Counter, Break |

(Three lights, so the fourth pip fills only through the Momentum quirk at three stacks, which upgrades
Titanfall to a wider aftershock.)

### 3.4 Weapon swap

Swapping during a recovery plays a **swap attack** unique to the weapon being drawn (longsword: rising
draw-cut; fangs: thrown dagger then blink to it; greatblade: dragging uppercut). Pips carry over.
Swap cooldown 4 s.

---

## 4. Defence, counters and position

- **Shadow Step** (unlocks at D-rank). After a perfect dodge, the next light or smash within 1.2 s
  teleports the player behind the attacker and plays a **Riposte**: a unique attack worth 3× ATK that
  always counts as a back attack and adds 18 Stagger. This is the reward for reading a boss.
- **Counter** (unlocks at D-rank). Some boss attacks flash **blue** on the boss's body during wind-up.
  Landing any attack with the Counter tag on the boss's front during that window cancels the attack,
  knocks the boss down for 2.5 s and adds 30 Authority. Missing a counter costs nothing but the hit you take.
- **Back attack.** Hits from within 60° of directly behind: +15% damage, +10% crit chance.
- **Head attack.** Hits from within 60° of directly in front: +25% Stagger.
- **Grabs.** Red telegraphs with a hooked outline cannot be countered. Caught players mash any attack
  key to escape faster; deployed shadows attack the grabber to free the player sooner.

Colour language (the same on every enemy, never broken):

| Signal | Meaning |
|---|---|
| Red floor shape | Damage lands here. Never hidden, on any difficulty |
| Deeper red with a hooked outline | Grab |
| Blue flash on the boss's body | This attack can be countered |
| White flash on a body part | That part can be broken right now |
| No colour | Safe. Safe spots are never painted; the danger is |

For a chain of strikes, only the next strike is drawn solid; the one after is a faint outline.

---

## 5. Gauges

| Gauge | Shape on the HUD | Fills from | Spent on |
|---|---|---|---|
| Health | bar | potions, level up, some talents | |
| Mana | bar under health | +3 per light hit, +6 per finisher, +10 per perfect dodge, 2 per second | skills |
| Chain pips | four diamonds over the action bar | light attacks | consumed by a smash |
| **Authority** | a cracked crown in three segments that fill with black flame | finishers (+6 to +18 by pips), perfect dodge +15, counter +30, stagger break +25, part break +40, shadow hits (+1.5, capped at 20 per 10 s) | one segment per shadow signature; all three for Monarch's Domain |

Authority is the class's identity gauge. The decision it creates: spend segments as they come on shadow
signatures, or hold all three for the Domain.

**Monarch's Domain** (V, unlocks at A-rank; needs three full segments). A 2-second staged cast: the
floor turns black from the player outward and every owned shadow rises, ignoring Command limits. For
12 seconds: all shadows fight, the player's attacks leave a shadow echo (40% damage, 0.3 s later),
cooldowns run twice as fast, and shadow signatures are free. This is the burst window; bosses are
built with moments where using it is the right answer.

---

## 6. Stats, levels, numbers

Three stat points per level; feats give more. **Rebalanced on 2026-12-01 (the user said yes).** The numbers are
`STATS` in `js/data/data.js`, and the tips read them from there. Attack = 12 + 2 × level + Strength. Points can be
reset in the hub for free (Status, RESET POINTS), but never in a gate.

| Stat | Per point |
|---|---|
| Strength | +1 attack (it was +2; each level now gives 2) |
| Agility | +1.5% attack speed (cap +40%), +1% crit (up to 100%), slightly shorter dash cooldown |
| Vitality | +14 health |
| Intellect | +6 mana, +10% skill damage (cap +250%) |
| Presence | +2% Authority gain, −2% shadow re-form time (cap −50%), +1 shadow level cap per 5 points |

Presence deliberately does **not** add shadow damage: summons that scale from the owner's stats ran away
in Hero Siege. Shadows have their own fixed per-level stats (section 8).

Damage = ATK × move multiplier × crit (1.6) × back (1.15) × counter (1.5) × target vulnerability.
ATK = weapon base (14) + 2 for each level after the first + Strength.

Keep numbers small. Level 1 lights hit for about 12. At level 50 a light hits for about 120 and a
1,000 crit on a finisher is the "wow" number. No five-digit hits.

Level cap for the first ten bosses: 50. Experience needed per level: `2 × (50 × level^1.6 + 30)` (doubled
in v0.15.0). Each mastery feat gives 1 stat point.

---

## 7. Skills

Four slots (Q E R T), chosen in the hub from every skill owned. Two sources:

- **Hunter skills** come from levelling. Ten of them.
- **Link skills** come from boss shadows. One per boss; using it while that shadow is deployed makes it a
  joint attack (the shadow performs its half at the same time).

Every skill has two **mutations**, unlocked in the talent tree. A skill uses one mutation at a time.

### 7.1 Hunter skills

| Lv | Skill | Cost / CD | Move | What it does | Tags | Mutation A | Mutation B |
|---|---|---|---|---|---|---|---|
| 1 | Umbral Rend | 20 / 4 s | 60% | Piercing crescent, 520 px, 2.6× ATK | | **Twin Rend**: two crossing crescents; the second returns | **Rend Step**: blink to the first enemy hit |
| 3 | Shade Step | 15 / 7 s | n/a | Blink up to 300 px, leaving a decoy that draws attacks for 2 s | Mobility | **Burst Decoy**: the decoy explodes for 2× ATK | **Twin Step**: two charges, no decoy |
| 5 | Vital Thrust | 20 / 6 s | 40% | Short wind-up stab, 3× ATK. From behind: always crits, double Stagger | Counter, Stagger 14, Back | **Vital Chain**: a back-attack crit resets the cooldown | **Impale**: pins and holds, dealing Break damage for 1.5 s |
| 7 | Cyclone Cut | 25 / 8 s | 80% | Spin for 1.2 s, six hits of 0.6× ATK; hold to extend at mana per second | Stagger 2 each | **Maelstrom**: pulls small enemies in | **Rising Cyclone**: ends in a launcher that grants 2 pips |
| 12 | Dread Howl | 20 / 14 s | 100% | Pulse, 260 px: small enemies are stunned 2 s; a boss is Marked (+15% damage from shadows, 8 s) | | **Rally**: also makes all shadows attack at once | **Terror**: marked small enemies flee into each other and explode on death |
| 15 | Skybreaker | 30 / 10 s | steered | Leap to the cursor (up to 420 px), slam for 4× ATK in 150 px | Break, Stagger 18, Mobility | **Fissure**: the slam sends a 300 px crack forward | **Grounder**: can target a flying boss, dragging it down |
| 18 | Ruler's Grasp | 25 / 9 s | 60% | Seize a loose object in the arena (debris, a thrown weapon, a small enemy) and hurl it for 3.5× ATK | Counter at range, Stagger 12 | **Orbit**: holds three objects circling as a shield before the throw | **Reel**: pulls the player to a wall, pillar or boss instead |
| 22 | Thousand Cuts | 35 / 12 s | 40% | 1.4 s flurry in a cone, twelve hits of 0.45× ATK, then a finishing cut of 2× ATK; grants 4 pips | Stagger 2 each | **Advancing Storm**: move at 80% during it | **Final Verse**: the last cut is a full Riposte |
| 26 | Mirror Veil | 20 / 15 s | 60% | 1.2 s stance: the next hit taken is negated and answered with a 3× ATK slash. Does not stop grabs | Counter | **Long Veil**: 2.5 s, answers twice | **Veil Break**: on success, the attacker's next move is slowed 40% |
| 30 | Quicksilver | 30 / 25 s | 100% | 8 s: +30% move and attack speed, dash cooldown halved | | **Overdrive**: 5 s, but also +30% damage | **Slipstream**: every dash in the window is a perfect dodge once |

**Gravecall (built in v0.16.0)** comes with Arise instead of a level. It costs 40 mana and has a 28 s cooldown.
Every small enemy that died within 520 units in the last 20 s gets up and fights for 10 s, up to 12 of them
(`GRAVE` in `js/data/skills.js`, code in `js/player/grave.js`).

- **Strength.** They use their normal numbers, not the weak horde ones they died with. Nothing about the
  hunter changes them. They have no level, cost no Command and are never saved.
- **Too few bodies.** The gate's own dead make up the numbers to four, so it also works on bosses.
- **Rules.** Champions don't answer, and nobody gets up twice. Bosses don't choose them as targets but
  can hit them. They take orders but don't appear on the signature wheel. They burn away harmlessly, leave
  nothing to re-form, and don't follow the hunter to the next room. It can't be used in exams.
- **On screen.** A low flame burns on each body that would get up, and the key shows how many will. In
  their last 1.8 s they flicker.

### 7.2 Link skills (one per boss; details of each boss are in `03-bosses.md`)

| Boss | Link skill | Cost / CD | What it does | Joint attack when the shadow is out |
|---|---|---|---|---|
| Ashfang | Alpha Lunge | 25 / 6 s | Dash-strike through enemies, 3.2× ATK | The shadow lunges the same lane a beat later |
| Bell Warden | Toll (**built**) | 30 / 10 s | A ring that runs out 340 units: 2.4× ATK, Stagger 16; enemies hit turn to the nearest shadow for 5 s | The Warden tolls too, with a ring of his own |
| Matron Silk | Web Trap (**built**) | 20 / 12 s | Throw a web 200 units wide that lasts 6 s. It hits each enemy once (1.6× ATK, Stagger 18) and holds small ones for 2 s | She comes for the first enemy it catches |
| Hale | Headsman | 30 / 11 s | Charged overhead cleave, 5× ATK, heavy Break | Hale cleaves from the other side |
| Hollow | Gallows Hook | 20 / 8 s | Hook line, 480 px: pulls a small enemy in, or pulls the player to a boss | Hollow hooks the same target and holds it 1.5 s |
| Forge Colossus | Forge Fist | 35 / 16 s | A giant shadow hand slams at the cursor, 6× ATK in 170 px, Break, Stagger 24 | Both hands clap instead |
| Thole | Outcry (**built**) | 35 / 16 s | Gather for 0.6 s, then sweep a beam across 60° in 0.8 s: 5× ATK, Stagger 20, reach 520. He can't move, and a dash stops it | Thole sweeps back the other way |
| Vael | Oathless Draw | 25 / 8 s | Iaido line dash, 4× ATK; pressed within 0.15 s of an incoming hit it becomes a counter worth 6× | Vael draws from the opposite end of the lane |
| Ixa | Stormcall | 30 / 14 s | Mark a lane; after 1.2 s lightning strafes it for 5× ATK | Ixa flies the lane herself |
| Lantern Saint | Black Lantern | 30 / 20 s | 260 px zone of darkness for 8 s: your cooldowns run 50% faster; enemies inside miss small enemies' attacks half the time | The zone follows her |
| Nhal | Undertow | 35 / 18 s | Whirlpool at the cursor: drags enemies in for 2.5 s, then a tidal line bursts through | Nhal's head erupts from the centre |
| The Architect | Override | 40 / 60 s | 5 s: all cooldowns reset and skills cost nothing | Shadows' signatures are free during it |

---

## 8. Shadows

### 8.1 Raising

- **Bosses.** After the kill, hold F. **Getting a boss's shadow for the first time is a chance** (v0.15.0;
  see `05-progression-gear-jobs.md`, section 4). After that, a better grade never fails. The grade comes from the **Dominance** score of that
  fight (clean dodges, counters, staggers, part breaks, speed, no potions). A better kill later upgrades
  the same shadow; it never downgrades.
- **Ordinary enemies.** Once Arise is unlocked, the dead sometimes leave a flame; hold F on it. **Since
  v0.16.0 this is rare:** 5 to 6% for horde enemies, and 16 to 20% for other small ones. Champions always leave
  one, and a marked enemy does at least half the time. A flame lasts 45 s (14 s before). These join at Common grade and rise in grade by levelling.
- **Roster.** One of each champion, and two to six of each pack type (`max` in `SHADOW_DEFS`). Older saves
  keep any extras.

| Grade | Dominance needed | Stat multiplier | Notes |
|---|---|---|---|
| Common | 0 | ×1.0 | |
| Elite | 30 | ×1.3 | |
| Knight | 55 | ×1.7 | |
| Commander | 80 | ×2.2 | |
| Marshal | 90 on the Red Gate version | ×2.8 | Changes the shadow's look (crown of black flame) |

### 8.2 A lead, and whoever else fits (v0.16.0)

The user asked for this: "go back to the old shadow system where you can choose one for 1 cost no matter
their cost and then stack little guys to fill out remainder or even later two big guys when you have
enough". It replaces v0.15.2's choice between one champion and a pack. **Any mix can fight together.**

- **Lead.** One deployed shadow leads, and costs 1 Command whatever its type (`LEAD_COST`). Any shadow can
  lead. If it's a champion, its **bond** is on. Bosses watch the lead more than other shadows.
- **The rest** cost their full price: 1 for Fanglings, Spiderlings, Slag Imps and Thralls, 2 for other small
  ones and the Ridgeback, 3 to 4 for other champions, and 5 for bosses. With two bosses out, only the lead's
  bond works, and they need 6 Command.
- **Choosing.** The first champion deployed takes the lead. If a squad only fits when its dearest shadow
  leads, that one leads. MAKE LEAD changes it, unless the squad would then cost too much.
- **No champion out:** a fallen shadow comes back twice as fast while another stands (`PACK_REFORM`: 10 s
  instead of 20 s). The old 25% bonus for a champion fighting alone is gone.
- **Command** starts at 3, with +1 at each rank exam (D, C, B, A, S) and +3 from the Sovereign branch: 11
  at most. Players can reach 4 today. **Two bosses need 6, which nobody can reach yet.**
- **Saves.** Save version 8. A squad from before v0.15.2 is kept. One from v0.15.2 or later keeps its champion
  as lead. The hub explains the change once.
- Shadows are chosen in the hub. Changing them at a rest isn't built.

### 8.3 Bonds

A bond works only while its champion leads and is standing, never in an exam, and grows with its grade (Common to
Commander). **Every new boss needs one.** It should suit that boss, change how the player fights, and not
repeat another. The HUD shows its name and whether it's ready.

| Champion | Bond | What it does |
|---|---|---|
| Ridgeback | Broad Back | Takes 40 to 70% of each hit on the player, within 320 units |
| Ashfang | Blood Scent | Pounces at a finisher's target for 1.5 times its damage, at most every 3.2 to 2 s |
| Bell Warden | Sanctuary | Blocks one whole hit and adds Stagger, every 18 to 12 s. The hit still counts for feats and Dominance |
| Vael | Second Blade | Every third finisher strikes again for 45 to 85% of its damage |
| Matron Silk | Common Thread | Lights tie enemies together for 5 s. A finisher on one shares 30 to 65% of its damage with the others, or adds 3 to 6 Stagger if there are none |
| Leaper | Snare | A perfect dodge holds the attacker for 1.4 to 2.6 s. Bosses, and heavy or rooted enemies, take Stagger instead |
| Warden | Stay of Execution | Once a room, a hit that would kill leaves 15 to 35% health |
| Golem | Furnace Heart | Every skill sets off a burst of 1.6 to 3 times the player's attack |
| Eel | Lifeblood | A finisher heals 2 to 4%, at most every 1.5 s |

Burning floors don't use up Broad Back or Sanctuary. Stay of Execution and Iron Will (the Vessel branch)
do nearly the same thing, so change one before building that branch.

**Attention (changed in v0.17.0, the user's decision).** **A boss aims at a shadow only about 10% of the
time** (`AT_SHADOWS` in `js/boss/ashfang.js`), and usually the lead. Before, it was about 55%. Taunts and
shades still work, and a blow still hits every shadow in its way. **The damage shadows deal shows in violet**
(`FX.tally`). Bosses answer with cleaves and tail moves that
punish shadows left alone. Every mechanic also works with no shadows, so Lone Monarch stays possible.

**Formations** (G, unlocked in the Sovereign branch): Spearhead (all attack the player's target),
Bulwark (stay between the player and the boss), Encircle (surround, favouring the rear).

**Signatures.** Each shadow has one signature move, fired from the hold-F wheel for one Authority
segment. Boss shadows' signatures are small versions of the boss's most recognisable move.

**Falling and re-forming.** A shadow at zero health collapses into a pool of shade and re-forms after
20 s (10 s in a pack while another stands). Holding F on the pool re-forms it at once for 15 mana.

### 8.4 Shadow levels

- Shadows earn experience while deployed (stored shadows earn 25%). Level cap = player level, plus the
  Presence bonus.
- Stats are fixed per level and per type, multiplied by grade. Nothing else scales them.
- Level 5: a passive trait. Level 10: a second basic move. Level 15: the signature upgrades.
  Level 20: soldiers and elites rise one grade (once).

---

## 9. The System layer

- **Rank.** E to S. Each rank has its gates; the rank's last boss opens the **rank exam**, a short
  staged fight in a measuring hall. Passing grants a Command point and unlocks the next rank. (E and D
  are built, with the D-rank exam: see "As built (v0.14.0)" in `04-build-order.md`.)
- **Job trial** (D-rank). A solo survival fight in a sealed gate, ending in the moment Arise becomes
  usable on ordinary enemies and the Twin Fangs are granted.
- **Daily quest.** Three small tasks that complete during normal play (for example 10 perfect dodges,
  5 four-pip finishers, 80 kills). Reward: one stat point and a key. Missing a day costs nothing.
- **Keys and the Penalty Zone.** A key opens a short optional survival arena with heavy rewards
  (materials, shadow experience). It is a choice, never a punishment for not playing.
- **Titles.** Each boss's five mastery feats grant a title when all are done. One title is worn at a
  time for a small themed effect.
- **Red Gates.** Any cleared gate can reopen one rank higher. A Red Gate boss gains moves it did not have
  before; it is not just more health. Details are kept in `SPOILERS-red-gates.md`.

### Gear

See `05-progression-gear-jobs.md` for the newer plan. Kept deliberately light. Each boss drops materials from its broken parts. Materials forge one weapon
(for one weapon type) and one armour piece per boss. Each has small stats and one effect that changes
how something behaves. No random rolls, no upgrade treadmill.

### Consumables

| Item | Per run | Effect |
|---|---|---|
| Potion | 3 | Restores 40% health |
| Shade Flask | 1 | Restores 50 mana and re-forms every fallen shadow |
| Break Charge (Vessel talent) | 2 | Sticks to a boss part; heavy Break damage after 2 s |

---

## 10. The Throne (talent tree)

Design rules:

- A talent gives a new ability or changes how something behaves. At most one plain-number node per branch.
- Free respec in the hub.
- **Every tree has its own tab, layout and picture (the user's idea, 2026-12-01), so each can grow alone:**
  Blade (a sword), Phantom (crescents), Sunder (a split shield), Sockets (a ring), then the sealed
  Sovereign (a crown), Umbra (a moon) and Vessel (a heart). Layouts are `TREES` in `js/ui/throne.js`. To add
  a talent, put it in its branch or line in `js/data/talents.js` and give it a place in that tree's `at`.
  `tools/talents.html` finds any that are missing, touching or off the edge, and checks row order. It also
  checks each branch's exact mix of talents, so update that when a branch grows.
- The links between talents are only for show. What opens a talent is the points spent in its branch,
  shown beside each row (0, 2, 4, 6 and 8). Saves hold only talent names, so moving one on its tab is
  safe. Changing a ring isn't: a save that breaks the new rules can lose talents, with their points returned.
- Each of the five branches has twelve nodes: seven behaviour nodes, three mutation sockets, one notable
  and one keystone. With eleven **shadow sockets** and three Sunder talents, there are 74 in all.
- **Sunder I to III (built):** each adds 50% to the damage hits do to boss parts, up to 2.5x. Each needs the
  one before it, and none counts toward a branch. Anyone can break parts; these make it faster.
- Points: one per level from level 2 (49), plus one for completing all five feats on a boss (10). 59
  points for 74 nodes, so most of the tree but not all of it. Reaching a keystone needs eight points in
  its branch.
- Mutation sockets cost one point each and unlock both mutations of that skill; the player picks which
  is active in the hub.

Blade and Phantom are built. Some of it differs from the tables below, including Launcher, Predator,
Afterimage, Impale and the numbers for the longsword's Severance: see "As built (v0.13.0)" in
`04-build-order.md`.

### Blade: chains and finishers

| # | Node | Effect |
|---|---|---|
| 1 | Fifth Strike | The longsword chain gains a fifth light. At five pips the smash becomes **Severance** |
| 2 | Rolling Edge | The end of any finisher can be cancelled into a light that starts at two pips |
| 3 | Launcher | Rising Fang also launches armoured enemies, and lights hold airborne enemies up longer and deal 25% more to them |
| 4 | Aftercut | A four-pip finisher leaves an echo slash 0.6 s later for 40% |
| 5 | Moving Edge | Light attacks slow movement to 80% instead of 60% |
| 6 | Whetted (number) | +8% light attack damage |
| 7 | Reaper's Reach | Finishers that kill an enemy send a crescent onward from the corpse |
| S | Sockets | Umbral Rend, Cyclone Cut, Thousand Cuts |
| N | **Heavy Rhythm** | Three different finishers in a row arm a Flourish: the next smash is the four-pip version for free |
| K | **Unbroken Chain** | Dashing no longer resets pips, and pips never decay while an enemy is within 400 px |

### Phantom: dodging, position, crits

| # | Node | Effect |
|---|---|---|
| 1 | Second Wind | Dash holds two charges |
| 2 | Twin Riposte | Shadow Step can be used twice after one perfect dodge |
| 3 | Slipstream | Dashing through an enemy marks it: your next hit on it is a back attack from any angle |
| 4 | Blink Strike | Holding left click through a dash turns the dash into an attack that keeps the chain and adds a pip |
| 5 | Ghost Walk | After a perfect dodge, enemies lose track of you for 1.5 s and turn to your shadows |
| 6 | Predator | Five hits on the same weak point expose it: guaranteed crits there for 3 s |
| 7 | Keen (number) | +6% crit chance from behind |
| S | Sockets | Shade Step, Vital Thrust, Mirror Veil |
| N | **Deadly Tempo** | Each perfect dodge in a fight adds 5% speed, up to five times, until you are hit |
| K | **Afterimage** | A perfect dodge leaves a clone that repeats your next three attacks at 50% |

### Sovereign: the army

| # | Node | Effect |
|---|---|---|
| 1 | Deep Roster I | +1 Command point |
| 2 | Deep Roster II | +1 Command point |
| 3 | Deep Roster III | +1 Command point |
| 4 | Shared Fury | A four-pip finisher makes every shadow attack at once |
| 5 | Formations | Unlocks G and the three formations |
| 6 | Rearise | Shadows re-form in 10 s; re-forming by hand is free |
| 7 | Shadow Exchange | New command on the wheel: swap places with a shadow, briefly invulnerable. 12 s cooldown |
| S | Sockets | Dread Howl, plus two free sockets that take any link skill's mutations |
| N | **First Command** | The first signature in each fight is free, and signatures add 20 Stagger |
| K | **Legion** | Your pack holds two more points of Command |

### Umbra: skills and mana

| # | Node | Effect |
|---|---|---|
| 1 | Overflow | Mana gained at full becomes Authority |
| 2 | Echo Cast | After a skill, your next light within 1 s also fires a small shadow bolt |
| 3 | Spell Chain | Three different skills within 6 s refund the first one's cooldown |
| 4 | Sigil | Skills leave a 4 s sigil on the floor: standing in it restores mana; shadows in it attack faster |
| 5 | Umbral Blade | After spending 50 mana, lights fire short ranged slashes for 5 s |
| 6 | Chain Burn | Using a skill at four pips spends them: the skill is free and gains the Counter tag |
| 7 | Deep Well (number) | +20 maximum mana |
| S | Sockets | Skybreaker, Ruler's Grasp, Quicksilver |
| N | **Fifth Seal** | A fifth skill slot on the middle mouse button |
| K | **Blood Price** | Skills cost health instead of mana (never the last point); skill damage heals 15% of what it deals |

### Vessel: survival, risk, items

| # | Node | Effect |
|---|---|---|
| 1 | Iron Will | Once per fight, a killing blow leaves you at 1 health and untouchable for 2 s |
| 2 | Rally | 40% of damage taken stays as grey health for 5 s and is won back by dealing damage |
| 3 | Field Alchemy | Potions are thrown: they also heal shadows in the splash. +1 potion |
| 4 | Break Charges | Adds the Break Charge consumable |
| 5 | Stoneblood | You cannot be flinched during a smash wind-up |
| 6 | Devour | Killing a small enemy with a finisher restores 4% health |
| 7 | Hardy (number) | +8% maximum health |
| S | Sockets | Three free sockets that take any hunter skill's mutations |
| N | **Berserk** | Below 35% health: +20% speed and double Authority gain |
| K | **Lone Monarch** | With no shadows deployed, each Command point gives +6% damage and +4% damage reduction, and F becomes **Monarch's Blow**, a personal burst strike |

### Shadow sockets (the ring)

One per boss. A socket opens only while that boss's shadow is owned, and its strength follows the
shadow's grade. This is the tree's link to refighting bosses.

| Boss | Socket | Effect (scales with grade) |
|---|---|---|
| Ashfang | Pack Hunter | Your dash leaves a spectral wolf that bites the first enemy it crosses |
| Bell Warden | Resonance (**built**) | Every fourth finisher that lands sends out a ring (300 units): 0.6× ATK, and 10, 13, 16 or 20 Stagger by his shadow's grade |
| Matron Silk | Silkstep | Perfect dodges leave a web that slows enemies crossing it |
| Hale | Sentence | Finishers on a staggered enemy deal extra Break damage |
| Hollow | Tether | Your hooks and pulls reach further, and pulled enemies arrive stunned |
| Forge Colossus | Tempered | Three finishers in 10 s heat the blade: lights burn for a short time |
| Vael | Mirror | The Riposte hits twice |
| Thole | Hold Fast (**built**) | Bosses you stagger stay down 0.4, 0.6, 0.8 or 1 s longer by his grade, and so does anything you knock down. It is the 11th socket, so it has its own spot on the ring |
| Ixa | Static | A perfect dodge charges you; the next finisher arcs lightning to nearby enemies |
| Lantern Saint | Umbral Halo | Standing still for 1 s cloaks you in darkness: the next skill is stronger |
| Nhal | Undertow | Finishers drag small enemies toward the impact |

(The Architect's shadow has no socket; its reward is the Override link skill.)

---

## 11. How the kit grows (one idea per step)

| Point | New thing | Why here |
|---|---|---|
| Start (E) | Chain, three finishers, dash, Umbral Rend | The whole core loop with nothing extra |
| Level 3 | Shade Step | A second way to move before the first boss |
| After Ashfang | Arise, one shadow, Alpha Lunge, first talent points | The genre's promise, delivered early |
| D-rank | Perfect-dodge Shadow Step, counters, back attacks | Bell Warden teaches all three |
| Job trial | Twin Fangs, soul raising, Authority and signatures | A full squad for the first time |
| C-rank | Part breaks matter, Charged Edge, gear forging | Bosses now have things worth breaking |
| B-rank | Weapon swap attacks, formations, clashes | Enough tools that combining them is the skill |
| A-rank | Monarch's Domain, Greatblade | The burst window and the heavy weapon |
| S-rank | Keystones in reach, Override | The build is complete; the finale tests all of it |

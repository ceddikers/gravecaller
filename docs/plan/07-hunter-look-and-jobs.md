# 07. The hunter's new look and the two jobs

From the user's notes of 2026-12-02. This replaces the three-job altar plan in section 6 of `05-progression-gear-jobs.md`
(Stillblade, Nightfang, Gravebinder). **Both jobs are in the game since v0.23.0 "Two Paths" (section 10).**

## 1. What the user decided

- The hunter's base look should have the **vibe of the lead in Solo Leveling, "but maybe a bit different"**: messy black
  hair over the eyes, a long dark open coat over a plain pale shirt, slim dark trousers, a cold blue shadow aura. Mood only:
  never copy that character's outfit, weapons or name.
- After Eschar, the player picks one of **two jobs**. The choice is locked, with a costly switch in the hub, and talents stay.
- **Necromancer job:** robes, and a **scythe** ("scythe is cool yeah"). It puts more power into the shadows than into fighting.
- **Shadowblade job:** keeps the sword. Slimmer, cooler armour: "less bulky more slim but.. cool sexy".
- **Gear changes its look based on the job** ("idm the redraw job"). Each armour set has a base look and a look for each job.
- **Necromancer armour sets each have a different hood.**
- **Names are Claude's choice.**

## 2. Names (Claude's choice, open to change)

| Job | Name | Why |
|---|---|---|
| Necromancer | **Mourncaller** | He calls up the mourned dead. It sits beside the game's own name without repeating it |
| Shadowblade | **Gloamblade** | Gloam is the half-dark at dusk: a blade fed by shadow, not a shadow itself |

## 3. The base look (before a job)

- **Kept from the current hunter:** proportions, poses and animation timing, the silver lock of hair, the blood-red coat lining,
  the black sword with the blue core. These keep him his own character.
- **New:** messy black hair falling over his eyes instead of big swept spikes; a long dark coat worn open, hood down behind the
  collar; a plain ash-grey shirt; slim dark trousers and low boots; a lean build.
- **Removed:** the spiked shoulder plate and the soul-fire gauntlet (most of the bulk). The crimson scarf is optional.
- **Eyes:** dark most of the time (the art style's tiny eyes). They glow cold blue only while he uses shadow powers or raises a
  shadow, so the glow means something.

## 4. Mourncaller

- **Body:** a long, ragged robe over the coat, hood up, loose sleeves, a torn hem that sheds shadow smoke as he moves.
- **Weapon:** a scythe, long enough to read clearly at sprite size. Wide sweeps, hooks that pull enemies in, and a slow,
  heavy L×4 heavy finisher. **It needs a whole new attack set** (light combo, heavy attacks, dodge cut, finisher), so this is the larger job.
- **Play:** more power through the shadows, abilities built from the shadows he owns (from the user's notes).
- **Gear:** each armour set becomes a robe version with **its own hood**: for example a cowl of wolf pelt (Ashfang's set), a
  drowned bell-bronze hood with a veil (the Warden's), a hood that closes like a helm (The Empty Helm stays closed).

## 5. Gloamblade

- **Body:** close-fitting black armour over dark leather, plates only on the forearms, shins and chest; a high collar; long split
  coat-tails that whip after him. Rare sharp highlights, a long lean outline, straight legs. Light and quick, not heavy.
- **Weapon:** the sword, with the attack set he has now. Shadows power his blade and abilities (from the user's notes).
- **Gear:** each armour set becomes a slim, fitted version of itself. The Empty Helm stays closed.

## 6. Cost

- A new base body means refitting all three armour sets and The Empty Helm, then checking `tools/sync.html` (moves as one)
  and `tools/armor-check.html`.
- Gear looks: 3 sets × 3 looks (base, Mourncaller, Gloamblade), each in 8 facings. More sets (Silk, Thole, Eschar) would also need 3 looks.
- The scythe's attack set, effects and sounds.

## 7. Order

1. **Concept sheet** (`tools/`, no game code): the new base look and both jobs in all 8 facings, idle and walk, plus a few test
   swings of the scythe and the sword. The user approves before anything else, as with Chiyo.
2. The new base look in the game, with the three armour sets refitted.
3. Gloamblade (the smaller job: same weapon), with its gear looks.
4. Mourncaller with the scythe, its attack set and its hooded gear looks.
5. The job choice after Eschar and the costly switch in the hub.

This comes after the gear rework (v0.22.0), which the user asked to build first.

## 8. Concept sheet (made 2026-12-02, awaiting the user's notes)

The user asked for "design concepts for each armor set for both jobs", based on the armour as it is now. Made in
`tools/jobs/` (kept out of git), on a frozen copy of v0.21.0 in `tools/jobs/game/`, so no game file changed. The
pictures and GIFs are in `tools/jobs/shots/`. `sheet.html` shows any look from every side (`?looks=mourn:hide,gloam:`,
`&rows=stand,run,HEAVY`, `&old`, `&lit`), and `film.html?look=...` plays it with the real Player. `python -B gifs.py`
remakes the GIFs. The server `gravecaller-jobs` (port 8163) serves it.

- **New base look:** flatter, messier hair falling over his eyes (top lowered two rows, locks hanging to the jaw), the
  silver lock and the red lining kept, an open dark coat over an ash-grey shirt, no scarf, pauldron or gauntlet. His
  left hand keeps a black glove lit by soul fire.
- **Mourncaller:** deep pointed cowl (his face in shadow, eyes always faintly lit), capelet, a robe wrapped left over
  right with a crimson sash, split up the front to show the lining, wide lined sleeves. The scythe stands upright beside
  him at ease, blade hooked forward; in attacks it uses the sword's swings for now.
  - Ashfang's set: ash-grey pelt hood with laid-back ears, a fur ruff, the wolf's lit eyes and fangs over his brow, a mantle of long locks, a string of fangs at the sash.
  - Warden's set: a rounder hood with no point, a bronze circlet sunk in verdigris, chains at the temples, drowned-green robe, two green stoles ending in small bronze bells.
  - Empty Helm: the closed helm under a wine hood, horns through it, a blue steel clasp at the throat. (The helm stays closed.)
- **Gloamblade:** a fitted near-black cuirass with a thin seam of soul fire, a narrow waist, small tassets, slim plated
  arms with soul-fire lines along the vambraces and a short elbow fin, knee points, a high collar behind the jaw, and the
  coat cut into long swallowtails lined in red. One swept plate on the sword shoulder.
  - Ashfang's set: the wolf skull on the sword shoulder, a narrow ruff of burnt fur, ember-red lining.
  - Warden's set: one tall, narrow wing swept up and back off the sword shoulder, cold steel.
  - Empty Helm: the closed horned helm, two slim blades on each shoulder, wine swallowtails.
- **Known gaps (concept only):** the scythe has no attacks of its own yet; the Gloamblade reads closest to the base look
  at game size; lying down uses the old body; no weapon variants of the scythe (Alpha's Tooth, the Clapper, Oathless);
  not checked with the move-as-one tools.

## 9. How each job holds its weapon, and its attacks (a proposal, 2026-12-02)

**The user's words:** "gloamblade and mourncaller should change how they hold their weapon, mourn gets an entirely new
set of LC/RC where maybe they can involve interacting with the summon/vice versa? whereas gloamblade should have a new
stance while holding/attacking as hes more comfortable with the sword." And for the Gloamblade: combos "involving the
sword, with darkness particles around it, maybe even like a LC3 being like, instead of the pounce, he has a sort of like
stand in place and calls darkness around him, rising from the ground. i want the hand that isnt holding the sword to
kind of have like a shadow aura around the arm and that gets entailed into the moves."

**Claude's reading:** "LC3 instead of the pounce" is three light attacks then a heavy attack, which today is
Gravebreaker (the leap and slam). Everything below that isn't one of the user's ideas is Claude's suggestion: names,
numbers and which pip count each heavy attack sits on.

Rules that still hold: the four pips work the same way (lights build them, a heavy attack spends them); the fifth light
needs the Fifth Light talent; **crafted weapons still change the L×4 heavy attack** (the user's note on gear), so each
job needs its own version of those; every move must also work with **no shadows out** (Lone Monarch).

### 9.1 Gloamblade: the blade, and the arm the shadows took

**Stance.** One-handed and easy: the sword low in his right hand, its point trailing near the floor, his weight back,
loose. He no longer swings it onto his shoulder at rest; he turns it once in a slow wrist roll and lets it hang. His left
arm, from the fingers to the elbow, is wrapped in moving shadow: black smoke with a cold blue-violet edge, specks drifting
off it. Running, the blade trails behind him and the shadow streams off the arm.

**Darkness on the blade (a job gauge, Claude's idea).** Every hit, by blade or arm, adds a mote of darkness that circles
the sword, up to five. They show how full it is. Heavy attacks spend them for more power, and five motes is when he looks
different (the arm's shadow climbs to the shoulder).

| Input | Move | What happens |
|---|---|---|
| L1 | **Gloam Cut** | A fast one-handed cut that leaves black specks along its path |
| L2 | **Grasp** | The shadow arm lashes out past the blade's reach as a claw of smoke, rakes, and drags small enemies a step closer |
| L3 | **Twin Edge** | A backhand cut, and the shadow hand rakes the same line right after: two hits |
| L4 | **Pierce** | A thrust; the shadow hand shoves the pommel and a lance of darkness carries on past the point |
| L5 (talent) | **Eclipse Turn** | A full turn: the blade cuts one side and the arm sweeps the other |
| R (no pips) | **Nightfall** | The shadow hand grips the back of the blade and he cuts flat and wide; a low wall of shadow flame burns along the arc behind the cut |
| L + R | **Rising Gloam** | The shadow fist strikes the floor and one tall column of shadow flame bursts up under the target and throws it (the launcher) |
| L L + R | **Umbral Reap** | A spin where the arm becomes a long whip of shadow: a wider circle than Crescent Reap |
| **L L L + R** | **Gloam Rising** (the user's) | He stands his ground and sinks the sword's point into the floor; his shadow arm rises, and darkness comes up out of the ground around him in two waves of black spikes and smoke. It throws small enemies and staggers big ones. He doesn't leap. Hits on him during it are reduced, but he can't dodge out early |
| L L L L + R | the weapon's finisher | His own sword: **Eclipse**, the bigger Gloam Rising (see 9.3): a pool opens under him, four arms of shadow flame spiral out of it, then the whole edge goes up in one ring and throws everything back. Crafted swords get their own (9.4) |
| perfect dodge | **The arm answers** | The shadow arm strikes back by itself as he dodges, a small free hit (Claude's idea) |

### 9.2 Mourncaller: the scythe, and the dead that fight with him

**Stance.** Both hands on the haft, held across his body, the blade high behind his shoulder like a reaper waiting. At
rest the scythe stands upright beside him (as in the concept sheet). He walks slowly, the robe hiding his steps, the
blade trailing. The scythe is slower and wider than the sword, and every move works with his shadows.

**The grave thread (Claude's idea).** Scythe hits tie a thin pale thread to whatever they hit. **His shadows go for
threaded enemies first** and hit them harder. And the other way round: **when a shadow hits a threaded enemy, his next
attack comes out faster.** With no shadows out, a small grave wraith (fixed health and damage, like Last Order's spirit)
takes the shadow's part in every move below.

| Input | Move | What happens |
|---|---|---|
| L1 | **Reap** | A wide, low sweep. Threads everything it touches |
| L2 | **Return** | The backswing hooks and pulls what it hits a step toward him |
| L3 | **Pass the Blade** | He swings, and his lead shadow (or the wraith) swings the same cut from the far side of the target |
| L4 | **Harvest** | An overhead chop that plants the blade in the floor and holds a small enemy there for a moment; his shadows pile in |
| L5 (talent) | **Wheel of Graves** | A full spinning sweep, and pale wraiths spin out from it |
| R (no pips) | **Hand Off** | He hooks the target and flings it toward his nearest shadow, which strikes it as it lands. With no shadow, he pulls it to himself instead |
| L + R | **Rise Beneath** | He slams the haft's butt into the floor and a shadow (his lead, or the wraith) bursts up under the target and throws it (the launcher) |
| L L + R | **Shepherd's Circle** | He spins, and every shadow near him spins its own attack at the same moment |
| L L L + R | **Reaping Order** | He raises the scythe and every shadow dashes to a threaded enemy and strikes it. Threads are used up for extra damage |
| L L L L + R | the weapon's finisher | His own scythe: **Last Harvest**, one huge arc; anything it kills is more likely to leave an Arise flame. Crafted weapons would need scythe versions |

### 9.3 The user's answers (2026-12-02), and what they change

- **"LC3 instead of the pounce" is right:** three light attacks then a heavy attack.
- **Crafted weapons become scythes for the Mourncaller,** each with its own L×4 heavy attack.
- **The job's own weapon repeats its three-light finisher on four lights,** as the base hunter's sword does today
  (Gravebreaker twice, the second bigger), "so that the players can always get a new finisher with a new weapon".
  So: the Gloamblade's own sword does **Gloam Rising** again on four lights, bigger (three waves, wider). The
  Mourncaller's own scythe does **Reaping Order** again, bigger (shadows strike twice). **Last Harvest** is no longer
  the own scythe's finisher; it could go to a crafted scythe or be dropped.
- The Gloamblade's crafted swords keep the four-light finishers planned in the gear rework (Feral Pounce, Great Toll,
  Oathbreaker, Widow's Line, Last Watch, Bloodwing).

**The crafted weapons as scythes (Claude's proposal, same materials and passives as the sword versions):**

| Weapon | Mourncaller's L×4 heavy attack |
|---|---|
| Alpha's Tooth | **Pack Harvest**: he hooks the target and his shadows (or the wraith) leap on it like a pack, each bite bursting its bleeds |
| The Clapper | **Death Knell**: he plants the scythe and strikes the blade like a bell; every echo in the room rings, and shadows standing in one strike again |
| Oathless | **Oath Unmade**: a huge rising backswing; right after a perfect dodge it deals 50% more and keeps 2 pips |
| Widow's Needle | **Spinner's Reel**: every threaded enemy is reeled in toward him on its grave thread, then cut in one sweep |
| The Long Watch | **Lantern Sweep**: a wide arc that sends a wave of lantern light along the floor, which his shadows follow |
| Red Pinion | **Red Sickle Moon**: a spinning arc of red feathers that heals him a little for each shadow it passes through |

### 9.4 The Gloamblade's own finishers for crafted weapons (user, 2026-12-02: "gloamblade should get different 4 finishers from the base class too")

So every crafted weapon gives three different L×4 heavy attacks: one for the base hunter (the gear rework's), one for
the Gloamblade and one for the Mourncaller. Claude's proposal for the Gloamblade, each built on the shadow arm and darkness:

| Weapon | Gloamblade's L×4 heavy attack |
|---|---|
| Alpha's Tooth | **Shadow Maw**: the shadow arm becomes a wolf's head of smoke that lunges and bites the target three times while he cuts behind it; each bite bursts its bleeds |
| The Clapper | **Dark Peal**: he drives the hammer down and darkness rings out from it three times like a bell; each ring leaves echoes, and darkness rises again from each one |
| Oathless | **Broken Vow**: the shadow hand grabs what is in front of him and drags it onto a reverse thrust; right after a perfect dodge it deals 50% more and keeps 2 pips |
| Widow's Needle | **Black Silk**: the shadow arm unravels into threads that catch every nearby enemy, and one pull draws them all onto the point |
| The Long Watch | **Lamp Eater**: the shadow hand closes on the blade's lantern light and snuffs it, and a wave of darkness runs out along the floor and back, cutting twice |
| Red Pinion | **Night Wings**: two wings of shadow burst from his back and sweep round him; each enemy they cut heals him a little |

### 9.4b Dark Toll replaces Dark Peal (user, 2026-12-02)

The user asked for one Gloamblade finisher where "the gloamblade holds the sword above his head for a bit and shadows
swoop in around it, increase the size of it by 2x, and then he slams in front of him", then for the shadows to be
"more wispy, like gusts of wind", "like a tornado of shadows forming around it". It is **The Clapper's** Gloamblade
finisher now, **Dark Toll**, in place of Dark Peal: he raises the sword straight up and holds it (about 0.6 s); gusts
of shadow wind spiral in and a tornado of shadow forms round the blade, narrow at his hands and wide at the top,
growing as he holds; black fire climbs the blade, and the blade grows to twice its length; then he brings it down in
front of him. The tornado comes down with it and bursts out at the floor as gusts; the floor breaks, black fire
erupts in a fan in front of him, lightning runs out, and one ring of darkness runs out like a bell struck once. GIF:
`tools/jobs/shots/5-gloam-dark-toll.gif`.

**Reworked after the user's notes (2026-12-02):** the blade itself no longer grows, and there is no set tornado.
Instead, soft **breaths of shadow** (no outline, see-through at the edges, fading in and breaking up into specks)
swirl round the raised blade from far out, winding tighter and faster as he holds it (now about 0.8 s), some rising
off the floor; they close on the blade and form a **shadow blade** over it, twice its length, black with a rim that
comes and goes and smoke drifting off its edges. When it is whole, lightning runs up it and a breath bursts off it;
then the slam. The user: "thats what im looking for but a bit more dramatic", so the gathering was made bigger.

### 9.4c Crafted finishers: first animations (2026-12-02)

All twelve have first animations in `tools/jobs/finishers.js` (`moves.html?look=gloam:&do=H4&w=tooth|clapper|oathless|needle|watch|pinion`,
`python -B fingifs.py gloam:clapper --out=name` for a GIF). Dark Toll is polished; the other eleven are rough and
still need a polish pass each (the Shadow Maw's head reads small, Night Wings were just made to stand up off his back).

### 9.4d Active abilities for each job (user, 2026-12-02: "i want each to have its own animations for the same abilities, but the ability themselves are pretty much the same still. just a bit different")

Same damage, cooldowns, mana and reach for both jobs, so neither is stronger with a skill. Each job does the skill
with its own animation, and gets one small twist that fits its way of fighting:
- The Gloamblade fights up close, so his twists pull enemies in, feed his darkness motes or leave black fire.
- The Mourncaller fights beside his shadows, so his twists tie grave threads, call his shadows in or feed Arise.

None of the twists adds much damage on its own. Talent mutations (A/B) still work on top.

| Skill | Gloamblade: how it looks | Gloamblade: twist | Mourncaller: how it looks | Mourncaller: twist |
|---|---|---|---|---|
| Umbral Rend | the shadow arm throws the crescent, a blade of black fire | each enemy it cuts gives a mote of darkness (up to 2) | the scythe flings a pale sickle | it curves a little toward the cursor, and threads every enemy it cuts |
| Shade Step | he bursts into black flame and re-forms at the far end | the shade he leaves is his shadow arm: it grabs the first enemy that attacks it and holds it for 0.5 s | he sinks into his own shadow and rises from it | the shade he leaves swings its scythe once as it fades (a small hit that threads) |
| Vital Thrust | the shadow hand shoves the pommel and a lance of darkness goes through | the lance carries on into one enemy behind, at half damage | the scythe hooks from behind and drags the blade through | if one of his shadows is attacking that enemy, it counts as from behind |
| Cyclone Cut | he spins with the arm out as a whip of shadow | while held, the whip grows a little longer each turn, up to a quarter more reach | the scythe turns like a wheel | his shadows nearby close in and circle him while he spins |
| Alpha Lunge | he lunges with a wolf's head of smoke on his arm | the smoke wolf bites and drags small enemies with him to the end of the lunge | a pale wolf runs beside him and they lunge together | with no Ashfang shadow out, the pale wolf still lunges, at half of Ashfang's damage |
| Toll | the shadow fist strikes the floor and a dark ring runs out | the ring pulls small enemies a step in toward him instead of throwing them out | he plants the scythe and rings its blade | his shadows inside the ring answer it: they attack faster for 4 s |
| Web Trap | the arm unravels into threads that spread into a web | what it catches burns in black fire for 2 s (small damage) | he throws a web of grave threads | everything it catches is threaded, and his shadows go for it first |
| Outcry | the beam comes from the shadow hand, black and violet | it leaves a low wall of black fire along the line it swept, for 2 s | the beam comes off the scythe's edge, pale | enemies it kills are more likely to leave an Arise flame |
| Gravecall | the dead rise in black fire | when they fall again, each bursts in black fire | the dead rise in pale light | the call reaches a fifth further (his job's identity) |

First animations (user: "start animating", 2026-12-02): the four skills learned by level, in tools/jobs/abilities.js,
filmed with skgifs.py into shots/8-skill-rend|shade|vital|cyclone.gif (both jobs side by side). Each twist works in
the concept, not only its look: the Gloamblade's shade grabs the wolf that lunges at it, the lance hits the wolf
behind, the whip's reach grows while held; the Mourncaller's sickle curves and threads, his shade swings as it
fades, his shadows rise behind a Vital Thrust target so it counts as from behind, and they circle him in a Cyclone
Cut. Spin after-images take the job's colour. The five skills taken from bosses come next.

Cyclone Cut's body motion, reworked for every job including the base one (user, 2026-12-02: "the character is a
spinning top, base job too"). The game turns the whole body, feet and all, as one piece at one speed. The new spin
(tools/jobs/abilities.js, spinPose; shots/9-cyclone-before-after.gif and 9-cyclone-jobs.gif):
- each half turn is slow at the plant and fastest through the cut; the chest leads the hips, and the head trails, then catches up
- the half turns alternate: a low one, bent over a flat sweep at knee height, then a high one, standing tall with
  the blade over his shoulder and a small hop; the slash tilts to match
- the feet take turns: one stays under him and swivels, the other lifts, steps round behind and sets down
- a quick gather (wound up the other way, low) before the first turn
Same hits, timing and reach. To move it into the game: Player.spinPose and updateSpin in js/player/kit.js, and the
Cyclone slash tilt.
User: "so much better" (approved).

The five skills taken from bosses, animated the same way (shots/8-skill-lunge|toll|trap|outcry|grave.gif):
- Alpha Lunge: the Gloamblade runs it behind a wolf's head of smoke on his arm and drags what it bites to the end;
  the Mourncaller runs it beside a wolf of his shadows that rises for it, then lunges at half of Ashfang's damage
- Toll: the Gloamblade's shadow fist goes into the floor and a ring of black fire runs out, pulling small enemies
  in; the Mourncaller drives the scythe's haft down and pale rings run out, and his shadows in the ring answer it
- Web Trap: threads stream off the hand (dark) or the scythe's tip (pale); caught enemies burn in black fire, or
  are threaded and his shadows go for them
- Outcry: the beam is black with a violet rim from the shadow hand and leaves a wall of black fire, or pale off
  the scythe's edge
- Gravecall: its flames are the job's own (black fire, or pale breath); the Gloamblade's risen dead burst in black
  fire when they fall; the Mourncaller's call reaches a fifth further
User (2026-12-02): "the animations overall look sick tho". Changes asked for:
- No big mouth on bites ("a bit tacky"). That is FX.bite in js/fx/fx.js, used by every wolf, Ashfang, the Matron and
  the beasts of the deeps; it is off in the concept, and in the game it should go everywhere, not only for the jobs.
  The Gloamblade's Alpha Lunge now reaches with a claw of smoke, not a wolf's head.
- The Mourncaller's Alpha Lunge: the scythe is spun. He grips it at the middle of the haft and it whirls round flat
  in front of him as he goes, a wheel of pale cuts, instead of the thrust.
- Every skill upgrade has each job's version (shots/8-upgrade-rend|shade|vital|cyclone.gif): Twin Rend (the
  Mourncaller's two sickles curve in and cross on the aimed line), Rend Step (through black fire, or down through
  his shadow), Burst Decoy (a ring of black fire, or pale rings), Twin Step (no shade, so the halves take its twist:
  the arm half grabs, or each half swings once), Vital Chain (a flash on the hand or a pale ring), Impale (a spike of
  black fire, or a pale thorn that threads), Maelstrom (shadow, or pale breath, winding in), Rising Cyclone (a
  column of black fire, or of pale breath). The five boss skills have no upgrades.
- Hit sparks, flares and blade trails now take the job's colours.
Talents that change the job combos: done after "ok its good, carry on", see 9.4f. The Gloamblade's Shadow Maw
finisher is a wolf's head of smoke that bites: ask whether it goes too.

Redrawn for every job, the base one too (user, 2026-12-02):
- Burst Decoy ("instead of having a big circle appear, I want it to kind of writhe around and grow a bit bigger and
  explode into shadows like the move from the rot swordsman"): no warning circle, rings or pool. In its last 0.75 s
  the shade writhes (each row of the sprite pulled side to side, more at the top), swells to about 1.4 times its
  size and shudders, wisps lashing round it; then it bursts into breaths of shadow flung out every way (black fire
  among them for the Gloamblade, pale breath for the Mourncaller). With Burst Decoy the Mourncaller's shade bursts
  instead of swinging. shots/8-burst-decoy-close.gif. (The "rot swordsman" reference wasn't found; built from the
  description.)
- Impale ("could fit the art style better", then "should look like something from the ground holding it in
  place, around it and not from the middle"): the dotted spokes, crystal blades and the blade through the middle
  are gone. Five or six claws of shade come up out of the floor in a ring round the enemy and curl in over it,
  uneven in height and lean, the far ones behind it and the near ones in front. They squeeze each time it bites
  and sink back into the floor at the end. The Gloamblade's lick with black fire; the Mourncaller's are pale bony
  fingers with knuckles; the base hero's are violet shade.
- Burst Decoy, fourth pass ("i want the black clone itself to like grow in certain parts like its bubbling and
  about to burst? maybe ballooning in parts?"): for its last second, parts of the clone itself balloon out: three to
  five round swellings of its own dark body push out of its outline (a shoulder, the head, its back), each starting
  at its own moment and growing, throbbing, until it is one swollen mass; then it bursts into shadows. They keep the
  clone's colours: black inside, the violet rim only where they stand out, a dim sheen where stretched.
  Then "a bit more dramatic!!!": up to seven swellings, about twice the size, with lumpy outlines that crawl; the
  throb hardens and speeds up, the whole shade swells by up to 40% and shakes harder; in the last quarter jagged
  cracks of violet light split open across it, turning white at the very end; then a bigger burst (more shadow,
  a harder shake and a moment's hitstop).
  Then "make sure the explosion is timed well! it should look like the clone itself explodes": for its last
  0.05 s it pinches in (to 90%) with its cracks and rim burning white; on the very frame it would vanish, its own
  swollen body (as last drawn) breaks into uneven pieces that fly out from its middle, falling a little and wearing
  away into smoke; the shadow burst starts from its full size, not from a point.
  Then "the explosion doesnt really match force of the build up": a ragged flash (spikes of light of every
  length, not a star) for its first frames; then a ball of shadow built of a dozen billows that roll out at their
  own speeds, lit on top and dark beneath, hot inside at first, thinning into holes as it spends itself; its pieces
  fly twice as fast; two smaller pops just after, off to the sides; the floor cracks, dust is thrown out, a hard
  shake and a short held frame. The Gloamblade's adds a ring of tall black fire, the Mourncaller's a column of
  pale breath. (A flat lumpy shape with an outline was tried for the ball and looked like a decal.)
  (Rejected on the way: rows pulled side to side; lens swellings lit from inside; small bubbles drawn on the skin.)
- Rend Step for the Mourncaller (user, 2026-12-02: "should have the dude spin at the end of the teleport too for
  added effect"): as he rises at the enemy he whips the scythe round once, both hands on the haft and the blade out
  flat, a pale ring of a cut round him (a small hit, 0.3 times his attack, that threads what it touches).

### 9.4f Talents that change the job combos (made 2026-12-02, awaiting the user's OK)

What each talent does is unchanged; only the look and a small twist are the job's. Concept in tools/jobs/abilities.js
(last section); films with tools/jobs/talgifs.py, side by side with the base hunter: shots/10-talent-*.gif.

| Talent | Gloamblade | Mourncaller |
|---|---|---|
| Fifth Strike: Severance | His shadow arm drags low through the floor as he dashes, leaving a smouldering furrow; the cut opens as a wall of black fire end to end that keeps burning low for a moment, dark cuts and a crackle of shadow along it | The scythe drawn back low and swept across as he passes, pale breath streaming off it; the lane opens as a row of pale reaping hooks, one after another; his shadows go for the first thing it opens |
| Aftercut | The repeat cut in dark violet with black fire (lane, ring or cone, whatever the finisher was) | The repeat in pale grey with breath and smaller hooks |
| Reaper's Reach | The kill goes up in black fire and throws a crescent of it that leaves a burning trail | A pale crescent that bends and hunts the nearest one still standing |
| Heavy Rhythm (Flourish) | The ring in bright violet; his shadow arm catches fire while the free finisher is ready. (The free finisher is already the job's own four-pip heavy attack) | The ring in white; pale breath winds up round him |
| Perfect dodge | Violet rings. **The arm answers** (9.1): the shadow arm lashes back at what swung, a small free hit (0.5 times his attack) | Pale rings; a grave thread is tied to what swung |
| Riposte, Twin Riposte | Gone in black fire and out of it behind; the arm takes hold of it (small enemies held still) as the blade comes round; dark crescent | Down through his shadow and up behind it; the scythe's backswing hooks it and pulls it to him; his shadows go for it with him; pale crescent |
| Blink Cut, Slip | Dark slash; the arm rakes along beside the blade, black fire on the way | Pale slash; pale breath off what he cuts |
| Phantom, Afterimage | The shade's arrival, swings, flames and cuts in dark violet and black fire | The same in pale grey and pale breath |

Also: the streaks torn off as he starts a dash and Slip's sparks take the job's colours, not the hero's blue.
Not changed: the Flourish pips on the HUD (still gold). Launcher has no look of its own.

### 9.4e The job pick screen (made 2026-12-02, awaiting the user's OK)

When Eschar offers the job choice, the game shows two tall cards side by side, one per job, each holding that job's splash art.
- The art: the user made one image of each job with an image tool (Gloamblade in a torch-lit dungeon corridor, Mourncaller on a throne in a graveyard with shadow wolves). tools/jobs/pixfit.py fits each to the game: it crops to 168 x 280 art pixels (3:5, a little wider than a loading-screen card so the wolves stay in frame), sharpens, scales down and cuts the colours to 40, with no dithering. Results are in tools/jobs/art/.
- The screen (tools/jobs/pick.html, drawn with the game's own pixel font and frames): title "CHOOSE YOUR PATH", the two cards, each with the job's name, one line and its three tags on a dark band at the foot of the art. The card under the pointer lifts and lights violet; the other dims. A line at the bottom says the path can be changed later at a heavy price.
- Eschar's words before the choice are not on this screen (they stay in his scene).
- Shots: tools/jobs/shots/6-pick-gloam.png and 6-pick-mourn.png.

### 9.5 Animations of both base combos (made 2026-12-02, awaiting the user's OK)

Built in `tools/jobs/` on the frozen v0.21.0 copy, so no game file changed: `moves.js` (both move sets: attack data,
key poses, slashes, effects, and hooks that send the Mourncaller's shadows), `moves.html?look=gloam:&do=chain|H0..H4|walk`
(the real Player against three practice wolves that only react; `&shadows=0` for none), `python -B movegifs.py` (the two
GIFs `shots/4-gloam-combo.gif` and `shots/4-mourn-combo.gif`). `look.js` gained the Gloamblade's hanging sword at ease,
the smoke on his off arm, and the darkness motes on the blade.

**Shadow flame (redone 2026-12-02 after the user said the purple fire "just looks like triangles").** Every Gloamblade
fire is now real fire rather than shapes: each flame breathes out puffs that rise, sway, shrink and tear off at the top,
in three lanes (a tall middle tongue and two shorter licks that part from it). The puffs merge into one black body with
a violet edge, a violet heart low down where they are young, and pale glints where the tips break away; embers rise
off them. A lone flame is always drawn as a small blaze of three tongues so it never reads as a blob. The four heavy
attacks with fire now look clearly different from each other: **Nightfall** a low flame wall along a wide flat cut,
**Rising Gloam** one tall column under the target, **Gloam Rising** one ring wave rolling out from him, and **Eclipse**
a spiral that ends in a ring burst.

**The user's shadow references (2026-12-02), and what changed.** The user sent pictures of glowing violet shadow
auras and a pixel-art sword wrapped in purple smoke, for mood only. The effects now follow that mood with our own
designs: the flame **glows** (bright violet body, lavender-white heart, a deep violet edge, smoke darkening to near
black at the tips), black **thorns** rimmed in violet curl off the flames, **twinkles** of light hang in the air,
**lightning** crackles up Rising Gloam's column, along the floor in Gloam Rising and out to the edge when Eclipse's
ring goes up, and **ribbons of violet light** swirl round him in Gloam Rising (two) and Eclipse (three). The off arm
has glowing veins that pulse, black thorns curling back off the forearm, strands of glow crawling toward the hand and
now and then a crackle off the fingers. A ribbon of violet smoke coils round the blade (thicker with each darkness
mote) and a wisp curls off the point.

**Darker, more like fire (user 2026-12-02: "less light, more dark, less cloud and more.. fire").** The flame is now
black-violet tongues with a glowing violet rim, a violet heart only low down and a hot spark at the root. Each puff is
drawn as a teardrop drawn up into a sharp point that leans with the sway, and thin streaks lick upward inside the body,
so it reads as many tongues rather than a cloud. The light ribbons are violet now, without the white.

**Not done yet:** sounds; the Mourncaller's grave wraith when no shadows are out; tuning (numbers are copied from the
sword's moves); the scythe's own slash shapes (it uses widened sword arcs); checks that the whole body moves together;
the crafted weapons' finishers (waiting for the OK, as the user asked).

**Open question:** whether the darkness motes and grave thread are the job gauges (section 6 of `05` gave each job a gauge, and X,
skills and a changed finisher; those aren't designed for these two yet).

## 10. In the game (user, 2026-12-02: "put them in the game")

Released as v0.23.0 "Two Paths" on top of v0.22.0 (backup before it: `_backup/v0.22.0-before-jobs/`).

- **Files.** `js/jobs/look.js`, `moves.js`, `finishers.js`, `abilities.js` are the concept files from `tools/jobs/`, moved
  into the game unchanged apart from their headers (and the concept's `?oldspin` switch, removed). `js/jobs/jobs.js` puts
  them to work. They load last in `index.html` (`?v=0.23.0`).
- **Save.** `s.job` is `'gloam'`, `'mourn'` or null (`newSave` in `data/data.js`). No new save version is needed: old
  saves read as no job.
- **When.** Once he is C-rank (Eschar beaten, `s.rank >= 2`), entering the hub opens **CHOOSE YOUR PATH** (the pick screen
  from 9.4e, with the two splash pictures in `art/jobs/`, the game's first image files). **NOT YET** (or Esc) puts it off;
  STATUS then shows "NO PATH CHOSEN YET" and a **CHOOSE A PATH** button. The first choice is free.
- **Changing.** STATUS shows the path and a **CHANGE PATH** button: the same screen, and picking the other card asks twice
  and costs **400 Grave Salt** (`JOB_SWITCH`, Claude's number: a weapon costs 100 to 180). Talents stay.
- **What a job changes.** His look in every armour set (the job looks draw their own weapon, so a crafted weapon's colours
  don't show on him, and its slashes keep the job's colours); the five light and five heavy attacks, guard and run; each
  crafted weapon's four-light heavy attack (the job's own version, `FIN`, its name shown in the Forge); all nine skills,
  their upgrades and the talents that change attacks (9.4d, 9.4f).
- **For everyone, the base hunter too** (approved in the concept): the new Cyclone Cut body, no bite mouths
  (`FX.bite`), the new Burst Decoy and Impale.
- **Not changed:** the base hunter's own look (the new base look in section 3 is only in the concept; the hunter with no
  job still looks as before), the HUD's Flourish pips, the Mourncaller's planned grave wraith for when no shadow is out
  (his moves simply go without one), and the crafted weapons' own passives (`wfin` in `player/gear.js`): a job's version of
  a finisher does its own thing instead (9.4).
- **Checks.** `tools/jobs/live.html` is the film harness of `moves.html` run on the real game; `tools/jobs/livecheck.py`
  plays every move, skill, upgrade, talent and crafted finisher for both jobs and the base hunter and reports errors.

# 14 · Hale and Hollow, and the Forge Colossus

The last two C-rank gate bosses, designed in full: how they look, how they move, every attack, their rooms, their
gates, their sound and music, and what they give. Written 2026-12-05 after the user asked for "a complete design plan
for the model, abilities, the flavor of the Hale and Hollow and the other C rank fight".

**Status: a proposal. Nothing here is built, and nothing is approved.** Both bosses were sketched in `03-bosses.md`
(sections 4 and 5) on 2026-11-28, before Thole, Eschar, Chiyo, the Living Sheath and Rourke existed. Those five took
several of the shapes the sketches leaned on, so both fights are redesigned here around what is still theirs alone.
Each part says what changed and why.

**Secrets.** The entrances, the staging of each phase change, the last acts, the endings, the Arise scenes and the Red
Gate versions are in `SPOILERS-hale-hollow-colossus.md`, so this file can be read without losing them. This file does
cover what each act adds to the fight.

**Read first:** `03-bosses.md` sections 1 to 3 (the rules every boss follows), and in the sprite library
`DESIGN-PHILOSOPHY.md` section 5 and `GUIDE.md` sections 4 to 6.

---

## 1. The short version

| | Hale and Hollow | The Forge Colossus |
|---|---|---|
| Gate | The Gallows Yard, level 16 | The Sunken Forge, level 18 (last C-rank gate) |
| Opens | once the Living Sheath is beaten | once Hale and Hollow are beaten |
| What it is | two executioners: a headsman and a hangman | a smith who is the building: a face in the wall and two working hands |
| The idea | two bodies, one life | you fight a place |
| The rule | **watch the rope.** Hollow lays it, Hale comes down it | **hot things hurt and are soft. Cold things are safe and hard** |
| The one image | a rope that runs through a ring, so every pull ends in one place: where the axe falls | the colour of heat on black iron |
| The glow | bone white (free) with rust for warmth | white-hot cooling to amber, with dark teal water |
| Teaches | choosing a target, where to stand, using the squad | aimed break damage at the right moment, cover |
| The player's own trick | make Hollow's hook catch Hale | lure a hot hand into the water so it cracks |
| New for the engine | a boss made of two bodies | the same thing, used for two hands and a wall |

Why this order: the Colossus's two hands need the two-body work the twins bring, and the last gate of a rank should be
the bigger event (rule 14).

---

## 2. Where they sit, and starting numbers

All numbers are places to start. Health is set from bot fights and then from the user's own kill times (section 2.2 of
`03-bosses.md`). Harder means more pressure, never more health.

| | Living Sheath (built) | Hale and Hollow | Forge Colossus |
|---|---|---|---|
| Level | 14 | 16 | 18 |
| Health | 60,000 | 68,000, then about 9,700 more for the last one standing | 78,000 |
| `might` | 3.9 | 4.2 | 4.4 |
| `reach` | 1.12 | 1.12 | 1.1 (hand shapes; cold wedges and safe gaps keep their size) |
| `par` (fast, slow) | 300, 390 | 310, 400 | 320, 410 |
| Arise chance (`will`) | 9 | 8 for whichever twin is last | 7 |
| XP | 1,500 | 1,700 | 1,900 |
| Acts change at | 55%, 25% | 58%, then the last stand | 62%, 28% |
| Attacks | 20 | 24, plus the last stand's | 15, plus the last act's |

After the Colossus the next step is the B-rank exam, which isn't designed.

---

# Part A · Hale and Hollow, the Twin Executioners

## A1. The fight on one page

- **What is happening in this room.** Two executioners are still at work in the yard they were kept in. One swings.
  One brings him the condemned. Between them they have one life and one pair of eyes.
- **The question the fight keeps asking.** "Where is the other one?"
- **The rule.** Watch the rope. Hollow's rope runs through an iron ring, so whatever he catches is dragged to that
  ring, and Hale's axe falls there. In the first act the ring is on the block. In the second it is on Hale's belt.
  A rope that is dark is only rope. A rope that lights is where the next blow lands.
- **The second rule.** Whichever twin you leave alone gets something ready. Hale sharpens his axe. Hollow ties a noose.
- **What is its own.** Nobody else in the game is two bodies. The warning for one body's attack is drawn by the other.
- **Where chance comes in.** Which shoulder, which twin takes the floor after the first pass through the list, and
  who a throw is aimed at. It can always be read: the lit eye says who, and the rope says where.
- **What players will talk about.** Being dragged across the yard to the block with the axe already raised. Making
  the hook catch Hale. The health bar burning from both ends. Which one they kept.

## A2. What changed from the old sketch, and why

| Old sketch | Now | Why |
|---|---|---|
| Hollow's hook on a chain, with a reel | A tarred rope with an iron hook | The Bell Warden is the chain boss (a reel is one of his parts), Ashfang has his chain since v0.34.0, and the hunter's sword has one. Nothing in the game is rope. Rope can also be a noose |
| Chain Whirl: a ring round him, safe close in | Gone | That is the Bell Warden's inside-or-outside by chain length |
| The Bond: both stronger when close, so pull them apart | Left alone, each twin gets something ready | Pulling two bosses apart is a chore for one player. This keeps the same pressure (you can't ignore either) and shows in the status row |
| Hook pulls you to Hollow | Hook pulls you to the ring: the block, then Hale | One fixed place where it all ends is easier to read than two moving ones, and it makes "hook into cleave" a thing you can see coming |
| Act II, the Exchange: they swap weapons | Act II, the Tie: the rope's ring moves from the block to Hale | The serpent now owns "who holds the weapon decides the moves", and Eschar owns the sword that changes his patterns. The swap is kept for the Red Gate |
| Four gallows posts to snag hooks | A clear yard: rings set in the wall, and the block | Thole's hall already has four breakable things in a ring, and hiding behind things belongs to the Colossus, the very next fight |
| Enemy "Condemned" that explode | Two new enemies that act out the boss's rule in small | See A12 |

Kept: one health bar and two wound tallies, the Sentence as the stagger check, hook into cleave, Headsman's Drop
and Shoulder Cleave, the last stand, raising only the last one standing.

## A3. The models

The hunter is 38 art pixels tall. Human bosses are heavy and about twice his height, and a bulked body gets a bigger
head (`GUIDE.md` section 6). The two must read apart as outlines alone, at a glance, from any side.

### Hale, the headsman

- **Outline.** A block. 80 pixels tall and 44 across the shoulders. Short thick legs, a long barrel body, no neck to
  speak of: the head sits low between the shoulders. Forearms thicker than his upper arms, hands 7 pixels wide.
- **From the side** (where upright bodies turn into towers): a forward hunch, the apron's belly line, and the axe on
  his shoulder sticking far out behind him.
- **Head.** A dark leather hood, **blunt and square at the crown, never pointed**, with a seam down the middle. The
  right eye-hole is stitched shut. The left is one lit slit under a heavy brow.
- **Body.** Upper arms bare, ash-grey with plum shadows (the one pale mass on him, so he reads on the floor).
  Forearms wrapped in dark leather strip. A long leather apron, rust-stained. A wide belt with an iron ring at the
  back (the rope goes there in Act II) and a whetstone hanging at the hip. Heavy boots.
- **The axe.** A headsman's axe as tall as he is: an 84-pixel haft with iron straps and a plain bearded head 26
  wide and 30 tall. Black iron, with light only along the edge. Big and plain, not fussy.
- **How he moves.** Slowly and without wasted steps. A stride takes 0.9 s; the hips come over the planted foot; the
  axe on his shoulder settles a frame after each footfall. Wind-ups coil deep (up to 1.6 times), tremble at the held
  beat, and his landings dip and shudder.
- **He breathes.** You hear him. Effort, breath, the stone on the edge.

### Hollow, the hangman

- **Outline.** A nail. 86 pixels tall and only 28 across the shoulders, with long shins, a short body, a long neck
  carried forward, and arms that hang to his knees. Not scrawny: the coat gives him a wide collar and weight.
- **From the side:** a stoop (head ahead of the shoulders), a thick coil of rope on his left shoulder, the split
  coat tail trailing, and the hook swinging below his right hand.
- **Head.** A sackcloth hood, slumped and shapeless, sack-brown (not white), tied at the neck with cord. One cut
  eye-hole on the right, lit.
- **Body.** A long near-black coat with a rust lining, cinched too narrow at the waist with rope, as if there is too
  little inside it. Rope wound round both forearms and hands. More rope worn across the chest: a thick diagonal.
- **The rope and hook.** A tarred hemp rope, drawn 2 pixels thick in two tones so the twist shows, dark brown when
  it's only rope. A black iron hook, 9 by 11 pixels, with its own sprite. The hook never hangs still.
- **How he moves.** Long quiet strides (0.62 s), heel first, hardly bobbing: he glides where Hale stamps. His
  throwing wrist is loose.
- **He makes no sound of his own.** No voice, no breath. You hear rope creak, the hook ring, and his coat. When he's
  hit, dust and old fibre come out, not blood.

### The pair

- **One pair of eyes between them.** Hale has the left, Hollow the right. Each slit is dull until that twin is about
  to act, then lit: a wordless answer to "which one do I watch". (Their eyes are drawn per view, not mirrored, or the
  lit side would swap.)
- **Colours.** Near-black for most of both bodies, with sharp light only on edges. **Bone white** is the one glow:
  the eye slits, a rope that has gone live, and a sharpened axe edge. It is kept well below white so bloom doesn't
  burn it out. **Rust** is the one warm colour: Hale's apron, Hollow's lining and cord. The yard floor is pale stone,
  lighter than both of them.
- **A live rope.** The bone white runs along the strands from Hollow's hand to the hook over about 0.3 s, so the
  light has a cause and a direction. Nothing flashes.
- **Small stories at rest.** Hale rolls his neck, thumbs the edge, moves the axe to the other shoulder. Hollow lets
  the hook swing and catches it, makes a loop and shakes it out, tips the sack head like a bird. Now and then one
  looks across at the other.
- **Being hit, and falling.** Each has his own recoil, knockdown and getting-up. Hale takes a step and plants;
  Hollow folds at the waist and swings back upright like something on a string.

### Skeletons (each built for its own body, nothing on shared defaults)

| | Hale | Hollow |
|---|---|---|
| Legs | 30 px (thigh 15, shin 15), feet 22 apart | 44 px (thigh 21, shin 23), feet close |
| Body | 30 px, three spine points, hunched 12° | 24 px, upright spine, neck 5 px carried 20° forward |
| Head | 16 px map scaled 1.25 with the body | 15 px |
| Arms | 34 px (upper 15, fore 19) | 40 px (upper 18, fore 22), fingertips at the knee |
| Elbows | back and down, barely out | back and down; throwing wrist turns 70° either way |
| Knees standing | 160 to 165° | 168 to 172° |
| Walk | 0.9 s a stride, hips over the planted foot | 0.62 s a stride, almost no bob |

- Bodies are sculpted and drawn at 32 angles. The two hoods are hand-drawn at six angles each, as Chiyo's face was.
- The rope is a chain of about 26 points with its own weight and sag (lighter and looser than the Warden's chain).
  Where it passes through a ring it slides; it is never blended between two holders. When the ring moves from the
  block to Hale, the rope is already through the new ring before it leaves the old one.
- Measure before animating: knee angles, elbow direction, arm swing against the opposite leg, and the hand-to-haft
  gap in every axe pose.

## A4. The arena: the Gallows Yard

A round exercise yard at the bottom of a prison drum (the engine's round pit, radius 640). The architecture does the
work, with nothing propped on the floor:

- **The wall** is two tiers of barred cell doors all the way round, with torch brackets between them.
- **The gantry** is built into the north wall above the yard's gate: a gallows beam and three nooses, out of reach.
- **Twelve iron rings** are set in the wall between the cell doors, at chest height.
- **The block** stands in the middle on a low round step, with an iron ring bolted to its side. It is low and small,
  so it hides nothing.
- **The floor** is pale flagstone with a darker ring worn by years of walking, and a gutter from the block to a drain.
- **Light.** A grey sky before dawn overhead, warm torches on the wall. Dark bodies on a light floor.

The one thing the bosses use: the rings. The floor is left clear on purpose. This fight is about where three bodies
stand, and the next fight is the one about cover.

## A5. How two bodies fight as one boss

**One of them has the floor.** In each set one twin attacks. The other walks to the far side of you and, if you leave
him alone, starts getting something ready. Two attacks at once happen only at marked moments (rule 8).

**The rope has three states, and each is a different picture.**

| State | Looks like | Means |
|---|---|---|
| Coiled | on Hollow's shoulder, the hook in his hand | he is working alone |
| Through the ring, dark | slack rope lying on the stones from the ring to Hollow | nothing yet |
| Lit | bone white along its length | the next blow is on this line or at its ring |

**One life.** There is one health bar with a portrait at each end. Damage to Hale burns it down from the left;
damage to Hollow burns it from the right. What is still lit in the middle is the life they have left. When the two
ends meet, the more wounded twin falls and the other makes a last stand. The bar shows at a glance who that will be.

**Two stagger bars,** one each, smaller than a single boss's. When one twin is down (4 s, +30% damage), the other
goes to him and fights from over him with his fast moves, so the window is real but you have to hold your ground.

**Left alone, each gets something ready.** Both show in the row under the boss bar (rule 18), with plain hover words.

| Twin | When | What he does | The result | Stop it by |
|---|---|---|---|---|
| Hale | not hit for 6 s and the hunter more than 350 away | kneels and runs the stone down the edge three times, each stroke higher in pitch | **Sharp:** his next cleave hits 35% harder and its shape is a fifth bigger. The edge glows until he uses it | any hit |
| Hollow | not hit for 6 s | squats on his heels and ties a noose, about 2.2 s | **Noose ready:** his next throw is the Noose, the grab that starts the Sentence | any hit: he drops the half-made knot |

This is where the squad matters. Shadows that aren't the lead go for the twin the hunter isn't fighting, and any hit
stops the sharpening or the knot. Alone, the player splits his attention, or lets one finish and deals with it.

**Where to stand.** Both twins try to get you between them. The line between them is where the joint moves happen,
so the habit to learn is: keep both on one side of you. Better still, keep Hale between you and Hollow (see A10).

## A6. The moves

Times are the readable wind-up. Every warning is the exact shape that hits, saved when the attack starts.

### Hale (9)

| Move | Range | Tell (a pose no other move has) | Shape | Answer | Twist |
|---|---|---|---|---|---|
| **Headsman's Drop** `drop` | mid, far | axe straight up in both hands, back arched, a long hold with a tremble, 1.1 s | a narrow lane 620 long; the axe sticks for 1.5 s | sidestep, then hit him while it's stuck | Sharp: the lane leaves a crack that bursts 0.8 s later |
| **Shoulder Cleave** `shoulder` | close, mid | rests the axe on one shoulder and sinks onto that leg, head turned that way, 1.25 s | half the yard on that side of him | cross to his other shoulder | Act II: a second one from the other shoulder, shown first as a faint outline |
| **Mow** `mow` | close | axe low and far back like a scythe, body twisted away, front heel up, 0.7 s | a flat 150° cone in front, reach 260 | get behind him | it is his answer to shadows bunched at his front |
| **Dragging Cut** `drag` | far | turns side-on and lets the axe head fall to the stones behind him; **blue flash**; sparks, 0.9 s | a fast lane 560 long that ends in a rising cut | counter from the front: the axe is knocked up over his head and its weight sits him down | a missed counter is the heaviest single hit of Act I |
| **Haft Check** `haft` | close | chokes up on the haft, butt end first; if you're behind him he only looks over his shoulder, 0.5 s | a short lane straight ahead or straight behind | step off his line | it shoves you toward the ring |
| **Reaping Round** `round` | close, two or more bodies near | one hand on the very end of the haft, the other arm thrown wide, 0.9 s | three quarters of a circle, 250 out; the quarter behind his start is safe | stand behind where he begins, or step out | his cleave for shadows left unattended |
| **Quarter the Yard** `quarter` | any | axe straight up with a short trembling hold, 1.05 s; the first two lanes show at once (the second filling slower), the slant from just after the first blow | three slams where he stands, each splitting a wide lane (110) right across the yard: along it, then a quarter turn and across it 1.45 s later, then an eighth of a turn and on the slant 1.4 s after that. They cross under his feet. Each tears open as a trench, stones thrown up along its edges, and **a trench can't be crossed** (by you, your shadows, or anything dragged or thrown) until they all grind shut together, 2.4 s after the last blow. The ground under his feet stays whole: the only way between pens is past him | stand in a pen and stay out of the next lane. Hollow isn't in it: left alone, he does his own thing meanwhile (usually his Knot, squatting in one of the pens), so the pen you pick decides whether you can reach him | Act II: the first pair is turned 45° and the slant comes square |
| **Whet** `whet` | when left alone | kneels with the stone | none: he becomes Sharp (A5) | hit him | |
| **Bare Hand** `back` | answer to greed | lets go of the stuck axe and turns, 0.45 s after a snarl and a red ring | a backhand cone 140 out | stop hitting when he lets go | then he wrenches the axe free |

### Hollow (13)

Hale is slow and heavy; Hollow fights dirty. The first seven are the rope work; the last six are cheats (the
scenes are in tools/twins/twins-dirty.js). Every cheat still keeps the fight's rule: a dark rope is only rope, a lit one
is about to hit, and nothing lands without its warning.

| Move | Range | Tell | Shape | Answer | Twist |
|---|---|---|---|---|---|
| **Hook** `hook` | far, mid | two slow underarm loops beside his knee; **blue flash** on the second, 0.85 s | a lane 600 long. Caught: you are dragged to the ring in 0.8 s and let go there | dodge it, or counter it: the pull turns round and he is dragged to the ring and dumped there | a miss bites the wall and sticks for 1.2 s (hit the hook: it's a part). If Hale is in the lane, it catches Hale (A10) |
| **Noose** `noose` | mid, only when Noose ready | spins an open loop overhead, two turns, 1.2 s | a circle 110 wide where you stand, locked 0.35 s before it lands; a grab (deep red, hooked outline) | dash out late | caught: the Sentence (A8). A miss leaves him empty-handed for 1.5 s |
| **Lash** `lash` | mid | whip arm back, body side-on, the rope trailing in an S, 0.55 s | two thin lanes 420 long: forehand, then a backhand aimed again 0.8 s later | sidestep each | |
| **Ring Swing** `swing` | far, Act I only | throws the hook into a wall ring (a clack, the rope lights), runs, and swings out along the wall, 1.0 s | a circle 120 wide where you stand, where he comes down feet first | dash out late | he lands on the other side of you, which is the point |
| **Heel** `heel` | close | lifts a knee, coat flaring, 0.45 s | a short cone that shoves you back | step round him | he takes three long strides away afterward |
| **Running Loops** `loops` | far | flicks small loops out along the stones | three marks that slide to where you stand, one after another, each closing after 1.2 s: **Snared**, feet held for 1.2 s (you can still attack) | keep moving | this pair's following hazard: in Act II loops also come under other moves. None while either twin is down |
| **Knot** `knot` | when left alone | squats on his heels, tying | none: Noose ready (A5) | hit him | |
| **Grit** `grit` | close, mid | drops low and rakes a fistful off the stones with his left hand, a scrape, 0.45 s | a cone 150 out. Caught: **Blinded** 2.2 s (past a small circle round you the yard goes dark; every warning still shows at full strength over the dark) | step out to the side | while you can't see, he walks round behind you and kicks you in the back (a Heel from behind) |
| **Feint** `feint` | far, mid | the Hook's wind-up and blue flash to the life, but the rope in his hand stays dark and the lane is only outlined, never filled | the hook jerks out a little way and back; 0.45 s later the real throw at wherever you went: red (no counter), quick, the rope lit. Caught: dragged to his feet and kicked down | read the rope, not the flash: don't dash or counter on a dark rope | it only exists because players learn to dash on the blue flash |
| **Trip Line** `trip` | any, mostly while you're busy with Hale | kneels and jams the hook into a crack, then backs away paying the rope out low across the yard (dark, flat) | cross it and it lights from his hand to the hook as he yanks, 0.25 s: tripped (knocked down; GET UP works) | step round its ends, dash across it, or hit the hook out of the crack (it's a part) | Act II: Trip and Drop |
| **Tacks** `tacks` | mid, when you chase him | backs away sweeping a hand low, two handfuls | iron tacks lie glinting on a strip between you for 6 s (outlined faintly while they lie): each step on them hurts a little and you move at 40% | go round | none while either twin is down |
| **Cheap Shot** `cheap` | when you hit Hale from behind or while his axe is stuck | a glint at his cuff and a white ring, 0.3 s | a knife flicked side-arm into your back: a thin fast lane. It breaks your combo (a flinch) and you **Bleed** 3 s | watch for the glint and dash | the pair's other answer to greed, beside Cover |
| **Possum** `possum` | after a big hit or a broken part | crumples to one knee, head hung, like a real stagger; but **his eye stays lit** (a real stagger puts it out) | come within 100 and he snaps up off the knee ripping the hook up from the stones: a short cone, knocked down | wait (he gets up after 2 s) or hit him from range | Act II: Lie Low |

### Together, from Act I (the ring is on the block)

| Move | Tell | Shape | Answer | Twist |
|---|---|---|---|---|
| **To the Block** `hook` + a finisher | as Hollow winds the Hook, Hale at the block raises a Drop or sets a Shoulder Cleave | the Hook's lane, then Hale's blow at the block about 0.5 s after you arrive | dodge or counter the Hook; if caught, dash the moment the hook lets go | a dodged Hook leaves Hale's blow falling on nothing, and stuck |
| **Down the Line** `line` | Hollow throws the hook past you into the wall. The rope from the ring to the wall lifts off the stones and lights from the ring outward, 0.9 s. Hale takes it in his left hand | a lane along the rope, 90 wide: Hale runs it with the axe dragging and cleaves at the wall end | step off the rope, either side | the throw itself is only a light hit |
| **Over the Back** `vault` | Hale's Mow starts as usual, but Hollow's eye lights behind him and Hollow breaks into a run at Hale's back, 0.7 s | Hale's Mow cone; as it ends, Hollow plants a foot on Hale's bent back and vaults over his shoulder, landing in front of Hale with a Heel, 0.35 s after the Mow | get behind Hale for the Mow, which is also where Hollow ran from: dash out to the side instead | one body springing off the other. Both are open for 0.8 s after, Hollow crouched from his landing |
| **Cover** `cover` | the other twin snarls (Hale) or his rope cracks (Hollow), with a red ring | one fast move across the brother you are punishing: Hollow's single Lash, or Hale's Haft Check | take your hits and step out | the pair's answer to greed (A9) |
| **The Sentence** `sentence` | see A8 | | | |

### Dirty tricks together (from Act II)

| Move | Tell | Shape | Answer | Twist |
|---|---|---|---|---|
| **Trip and Drop** `tripdrop` | Hollow's rope already lies across the yard; Hale stands at the end of a lane | cross the rope: tripped into Hale's lane as the axe goes up; the Drop's long trembling hold is your time | GET UP (SPACE) and spring out of the lane before it falls | the knockdown's own escape is the answer |
| **Blind Man's Cleave** `blind` | Hollow throws Grit | Blinded, Hale walks up and sets a Shoulder Cleave on you; you can't see him, but the wedge shows over the dark | get out of the wedge | the only warning you have is the warning |
| **Lie Low** `lowmow` | Hollow "staggers" to a knee right in front of Hale, eye still lit | run in for the free hits and Hale mows: Hollow drops flat and the axe goes over him into you | a lit eye on a downed Hollow means get out | his Possum with Hale's Mow behind it |
| **Under the Arm** `underarm` | Hale raises the Drop with Hollow standing hidden behind him; Hollow's eye lights past Hale's elbow | sidestep the lane and the hook comes out from under Hale's arms at where you stepped (blue: a counter works). Caught, you're dragged back into the lane while Hale holds the Drop for it | counter it, or dash out the moment the hook lets go | a counter drags Hollow out from behind Hale into the open |

### Together, from Act II (the ring is on Hale's belt)

Every pull now ends at Hale, wherever he is, and the rope between them is always in the room.

| Move | Tell | Shape | Answer | Twist |
|---|---|---|---|---|
| **To Hale** | as To the Block, but Hale braces where he stands, feet set against the pull | the Hook's lane, then his blow | the same | he doesn't have to walk anywhere, so it comes sooner |
| **Hauled Down the Line** `line` | the hook bites the wall past you; the rope lights; Hollow hauls hand over hand | the same lane, but Hale is pulled along it, sliding, much faster | step off the rope | the warning is still 0.8 s |
| **Clothesline** `clothes` | both turn to face the same way and Hollow snaps the rope tight between them at neck height: it lights end to end with a low twang, 1.2 s | they run 700 side by side; the rope between them sweeps a band as wide as they are apart | dash through the rope as it reaches you, or be outside either twin | they often turn and cross back on a slant; the second pass is outlined faintly |
| **Close the Gate** `gate` | only when you stand on the line between them: the rope snaps tight and low, both lower their heads, 0.8 s | a lane along the rope; they charge each other, pass shoulder to shoulder and swap ends | step off the line sideways | the standing-between-them rule, made into a move |
| **Stripes** `stripes` | they take opposite sides of the yard and turn the rope between them in great slow loops; each loop comes down with a crack | four full-width stripes that march across the yard toward you, 0.8 s apart, each next one outlined faintly; a struck stripe glows for half a second and is then safe | step into the stripe that has just landed, or dash through the next | after the fourth the rope lies slack for 1.5 s. This is their big set piece |
| **Gallows Lift** `lift` | Hale drops to one knee and lays the axe flat at his side, head out; Hollow sprints to him, 1.0 s | Hollow steps onto the flat of the axe head and Hale heaves: he goes up in a high arc over you and comes down hook first. A circle 140 wide where you stood, locked 0.4 s before he lands, and **he lands on the far side of you**, so you are between them | dash out late, then get both on one side again. Or run at Hale: he can't swing while he lifts, so the lift is a free window on him | replaces Ring Swing in Act II. The throw's sound is Hale's loudest breath in the fight |
| **Relay** `relay` | Hale turns side-on to Hollow and draws the axe back one-handed, like a man about to throw a stone; Hollow's rope lights, 0.9 s | Hale hurls the axe end over end along the line to Hollow: a lane. Hollow snags the haft with the hook, lets it carry him half round, and slings it back: a **curved** lane, shown faintly while the axe is still in the air, that ends in Hale's hands | off the straight lane, then off the curve. While the axe is away Hale is bare-handed for about 1.5 s: hit him, but he answers with Bare Hand | the weapon goes from one to the other and back, but it is never swapped (the swap is the Red Gate's) |
| **Haul Off** `haul` | you have hit one twin three times running from close: the other plants his feet and the rope between them lights, 0.5 s | the rope hauls the twin you are hitting out of your combo; he skids across the yard to his brother, and his slide is a lane that hurts | stop and step off the lane | their way of saving each other. Never twice in one set, and not while either is staggered |
| **Back to Back** `backs` | both hit recently and standing close: they set their backs together | a full circle 280 out, in two halves 0.8 s apart: Hale's Mow, then Hollow's Lash (faint first) | back off, or stand in Hale's half until it has passed and step across | the pair's second answer to greed |

## A6b. What other duo bosses teach (and what this pair takes from them)

Read 2026-12-05, at the user's ask for moves that are "super cool and well made", using Ornstein and Smough as the model.

| Fight | What makes it work, or not | What Hale and Hollow take |
|---|---|---|
| **Ornstein and Smough** (Dark Souls) | Two outlines you can tell apart at a glance: one quick and thin, one huge and slow. They flank you, so the fight is about where you stand. Kill one and the other takes his power, gets his health back and changes his moves, so which one you kill first changes the whole second half and what you're given. Its known fault: the slow one often hits from off screen | the block and the nail; "keep both on one side of you"; a last stand that depends on who falls first (in the sealed file); what you can raise depends on who is left. The fault is fixed by a rule below |
| **Demon Princes** (Dark Souls III) | the last one standing fights with the moves of whichever fell | the survivor takes something from the one who fell |
| **Lorian and Lothric** (Dark Souls III) | one carries the other; the weak one keeps raising the strong one | kept for the sealed file |
| **Godskin Duo** (Elden Ring) | one shared health bar, but both attack at once without end. Players call it chaos, not a test | one bar burning from both ends, but only one twin has the floor |
| **Theseus and Asterius** (Hades) | a team with roles: one sets up, the other charges into what was set up; they talk to each other; when one falls the other gets angrier | every pull ends where the axe falls; the eyes say who acts next |
| **Twinrova** (Ocarina of Time) | you turn one witch's attack onto the other | Hook the Headsman, and now Cut Loose |
| **Lechku and Nechku** (Okami), **Throne Watcher and Defender** (Dark Souls II) | kill both at about the same time, or one brings the other back | not taken: the one bar already makes you split the damage, without a timer to fail |
| **Mantis Lords** (Hollow Knight), **Valiant Gargoyles** (Elden Ring) | one first, then two: you learn each before you face both | Hale alone, then Hollow alone, then the rope |

**Rules for this pair, from those lessons:**

1. **One has the floor.** Two attacks at once only at marked moments, and then the second is shown faint first.
2. **Never from off screen.** When a twin is off screen his eye shows at the screen's edge on his side the moment it
   lights, and his wind-up is a quarter of a second longer. Nothing lands from where the player can't see it.
3. **Team moves use each other's bodies,** not just the same moment: one vaults off the other's back, one throws the
   other, the axe travels from one to the other and back, one hauls the other out of trouble. Each is a picture that
   only this fight has.
4. **Every team move ends with both open at once,** for at least 0.6 s. Living through it earns the best opening.
5. **Two tempos.** Hale holds long and hits once; Hollow is quick and in pairs. Joint moves mix them (slow, slow,
   quick), so the player's rhythm has to change in the middle.
6. **Each can be turned on the other.** Hollow's hook can catch Hale, and Hale's axe can cut Hollow's rope.
7. **Who falls first matters,** and the player chooses it by whom he hurts. The bar shows who it will be long before.

## A7. Acts and sets

- **Act I, the Yard (to 58%).** Hale first, alone. Then Hollow, alone. Then the rope through the block's ring and the
  first joint moves. The set list the first time through, one idea at a time:
  1. `drop`
  2. `mow`, `haft`
  3. `hook` (the first one is slower)
  4. `lash`, `heel`
  5. `hook` with `shoulder` (To the Block)
  6. `drag` (blue)
  7. `swing`, `lash`, then `mow` into `vault` (Over the Back)
  8. `line`
  9. `quarter`
  10. `loops` with `drop` (two at once, as seasoning)
  11. `knot` into `noose` into the Sentence. The first time, nobody can stop him tying it.
- **Act II, the Tie (to 0).** The ring moves to Hale. Ring Swing and the stuck-hook window leave the fight with the
  block's ring; Gallows Lift, Relay, Clothesline, Close the Gate, Stripes, Back to Back and Haul Off arrive. Both blue moves can come back to back.
  The solo moves return faster and in longer sets.
- **Hollow's cheats.** In Act I, Grit, Feint and Tacks join Hollow's list after set 7, one at a time; Trip Line, Cheap Shot
  and Possum arrive with Act II, and so do the four dirty combos (Trip and Drop, Blind Man's Cleave, Lie Low, Under the Arm).
  Hale gains nothing quick: his list stays slow and heavy, and his combos are where the cheats pay off.
- **Act III, the last stand** (about a seventh of the bar again). In the sealed file.
- After each list has played once it comes round shuffled (`nextSetOf`). `slow` (where the soft enrage starts) is set
  after set 11 in Act I and after set 12 in Act II.

## A8. The Sentence (the stagger check)

It is the thing the player most wants to stop, and it only happens because Hollow was left to tie his knot.

1. **The Noose** lands (A6). If it misses you and your lead shadow is out, it takes the lead instead (about one time
   in ten it aims there from the start). Then the check is about saving your champion.
2. **Held.** Hollow hauls the rope through the ring, and whoever is caught is dragged to the ring and held there.
   The stagger bar appears over Hollow, who is rooted and hauling.
3. **Hale walks over.** His axe rises through three heights as he comes: hip, shoulder, overhead. That is the timer,
   and it needs no words. About 4.5 s in Act I. In Act II the ring is on Hale, so the time left depends on how far
   he was from you when you were caught.
4. **Fill the bar.** Mashing fills it. Shadows hitting Hollow fill it much faster. Alone, steady mashing breaks it
   with about a second to spare.
5. **Broken:** the rope goes slack, Hollow sits down hard, and Hale's cleave buries itself in the block (Act I) or
   the stones and sticks fast: the longest opening in the fight.
6. **Not broken:** the cleave lands for 80% of maximum health. A held shadow is gone for twice its usual time.

Two lethal checks are never closer than 3 seconds, and a Noose is never thrown while another grab or check is running.

## A9. Parts, counters, greed, range

**Parts** (three, one for each piece of gear, v0.48.0 rule). Each twin has at least one, so aiming is also a choice
between them.

| Part | Where | Breaking it | Feeds |
|---|---|---|---|
| **Axe haft** (2,100) | Hale's axe, below the head | the head sits loose: Drop and Dragging Cut reach a quarter less, and he can't become Sharp. Teaches **Headsman** | the weapon |
| **Hood** (1,800) | Hale's head | his stitched side is bare: head hits crit, and he turns slower toward his blind side | the armour |
| **Hook** (1,700) | in Hollow's hand, or wherever it is stuck | a tine snaps: the Hook drags you only halfway to the ring, and the Sentence's bar is 30% shorter. Teaches **Gallows Hook** | the charm |

**Counters (blue).** Hale's Dragging Cut and Hollow's Hook. Both need entries in `BLUE_NOW` and the late-press rule.

**Greed.** If you've hit a twin in the last 0.7 s from close by, the set may gain one more move (35% in Act I, 45% in
Act II, 55% in the last stand), with a snarl or rope crack and a red ring first, never twice running. Hale answers
with Bare Hand or Haft Check, Hollow with Heel, and the pair with Cover or Back to Back.

**Range.** Each move is tagged by the hunter's distance from *that twin*, so the pair covers the whole yard between
them: Hale close and mid, Hollow mid and far. The joint moves are picked by where you stand against the line between
them (on it: Close the Gate; far from both: Clothesline or Down the Line). Rests: Quarter 20 s, Stripes 24 s,
Clothesline 14 s. The Noose has no timer: it comes only from the Knot.

**Statuses.** On them: Sharp, Noose ready. On you: Snared, and Hooked while you're being dragged.

## A10. The player's tricks, and showpieces

- **Hook the headsman** (the fight's own trick). Hollow throws along a straight lane. If Hale stands in it, because
  you kept Hale between you and Hollow, the hook bites Hale's harness. Hollow hauls before he sees what he's caught:
  Hale is jerked off his move and takes a big piece of stagger, and Hollow stands frozen for 1.5 s. Hollow circles
  to get a clear lane, so this is footwork, not luck.
- **Counter the Hook.** The pull turns round and drops Hollow at the ring, at Hale's feet: both in reach at once.
  If Hale's blow was already up, he checks it with a visible shudder and is open too.
- **Make Hale's finisher fall on nothing.** A dodged Hook wastes the blow he had ready.
- **Cut Loose** (Act II). While the rope lies on the stones between them, draw Hale's Drop or Dragging Cut across it.
  The axe parts the rope: every pull goes dead, and Hollow spends 3 s kneeling to splice it, open, while Hale
  stands over the cut end. Each brother turned on the other: the hook catches Hale, the axe cuts Hollow's rope.
- **Hit the bare-handed headsman.** In the Relay, Hale has no axe for about 1.5 s.
- **Showpieces:** the first Sentence; the hook catching Hale (player-caused); the countered Hook (player-caused);
  Cut Loose (player-caused); Gallows Lift; the Relay; Stripes; and two more in the sealed file.

**Shadows.** The lead fights the hunter's target; the rest take the other twin and keep him from sharpening or
knotting. Bosses still aim at shadows only about one time in ten: Reaping Round and the Noose are how.
**Alone.** Every mechanic has its way through: the Sentence breaks by mashing, the hook can be dodged or countered,
and a Sharp blow is bigger but is still one warned blow.

## A11. Sound and music

**Sound** (made sounds in the style of `sfx-new.js`, a little different each play, with the yard's echo):

| | Sounds |
|---|---|
| Hale | boot and buckle steps; three breaths of effort; the axe lifting (leather creak, a low iron hum); the swing (low and slow); axe into stone (crack and ring); stuck and wrenched free (a thunk, wood creaking); the drag (a scraping loop with sparks); **the whetstone** (three strokes rising in pitch, heard across the yard); the backhand |
| Hollow | no voice; **rope creak** whose pitch follows how tight it is; the hook's two loops (swish, swish); the throw (a hiss and rope running); hook into stone; hook into Hale (a clang and Hale's grunt); the lash crack; **the knot** (three dry rasps and a squeak as it cinches); coat flap; a puff of dust when hit |
| Together | the rope seating in the ring (a clack); **the rope going tight** (a low twang like a bass string: the cue for every joint move); the clothesline's hum; four cracks rising for Stripes; three heavy steps for the Sentence |

The two tells a player should learn by ear are the whetstone and the knot: each says "the other one is busy".
Hits on Hale thud like leather; hits on Hollow sound dry. Neither joins `STEEL`. The axe does clang.

**Music.** Bloodborne's strings-first colour (rule 10 of the rework in `13-score.md`): no organ, harpsichord, a
soprano "ooh", choir in block chords. Nothing heroic and no brass tune.

| Song | Plan |
|---|---|
| `boss-twins` | **A canon: two voices, one tune.** 6/4 at about 96, B harmonic minor. Each bar is a heavy beat and a light one: beat 1 is Hale (a low piano octave and bass drum), beat 4 is Hollow (strings struck with the wood, a harpsichord snap). Cellos and basses state one long tune; a solo violin answers with the same tune two bars later. Opens thin: the cello line alone over the two beats |
| the rise | a drop, then a hit: the solo violin holds one trembling note (a rope going tight), one bar of silence, then low piano, gong and choir |
| `boss-twins-2` | the canon closes up: the answer comes one beat behind, then the two play in octaves, tied. About 108, up a minor third to D minor, full choir doubling, violins high, a tubular bell on each downbeat. The hunter's call once |
| last stand | the same song with one voice gone (sealed file) |
| `gate-yard-hush` | a drone on B, long silences, a far whetstone and a rope creak in slow time, scraps of the tune on solo violin |
| `gate-yard` | the 6/4 heavy-and-light pulse with stabs and harpsichord |

## A12. The gate: the Gallows Yard (level 16)

**Three floors, with their own maps** (new shapes for `dungeon-gen.js`). No gate uses these, but 25 shapes exist
already, so each row names its nearest neighbour for the builder to keep clear of:

| Floor | Shape | What it is | Nearest existing shape |
|---|---|---|---|
| 1 | **block** | two rows of small cells either side of barred corridors: many small rooms, the corridors are the halls | `courts` (an old test shape of big rooms joined every way) |
| 2 | **pens** | two big open yards, each ringed by cells that open only onto it, with one gate between the yards | `den` (one middle, not two) |
| 3 | **keyhole** | a long straight walk that ends in a ring round the yard, with the portal on the ring's far side | `procession` and `cloister` (old test shapes; this joins the two) |

**How it rises, floor by floor:** rope. Floor 1 has empty rings and hooks on the walls. On floor 2 ropes hang from
the beams and a whetstone can be heard far off. On floor 3 every beam has a noose, the whetstone is close, and one
rope lies along the floor of each hall, leading the way to the yard: the first time the player follows the rope.

**Enemies.** The Warden (the yard's own jailer) is already in the game. Two new ones act out the boss's rule in small:

| New enemy | What it does | What it teaches |
|---|---|---|
| **Hookman** | throws a gaff and drags you a short way toward the biggest enemy near him | being moved is the danger, not the hit |
| **Prentice** | an apprentice with a heavy chopper: one slow overhead that sticks in the floor | punish the stuck weapon |

A marked pack on floor 3 pairs them: the Hookman pulls you under the Prentice's raised chopper. Older enemies fill
the mix as in the other C-rank gates. Material from the floors: **Tarred Hemp**.

**Lost party** (a suggestion, like the others): the Tolland party of four, a memory called **Reprieve** (once a floor,
the first grab or snare on you fails), and a title. **Old wound:** a bent tine left in a wall ring; break it and
Hollow's hook starts the fight cracked.

## A13. What they give

Only the last one standing can be raised. Owning both takes a second win with the other left for last.

| | Hale | Hollow |
|---|---|---|
| Shadow | a bruiser, cost 5 | a controller, cost 5 |
| Basic move | Mow | Lash, from range |
| **Bond** (as lead) | **The Block:** enemies you stagger stay down 1.5 to 2.5 s longer (bosses 0.5 to 1 s), and Hale's cleave on a downed enemy deals triple | **Short Rope:** Hollow hooks the enemy you hit with a heavy attack and holds it 1.2 to 2.2 s (bosses and heavy enemies take 4 to 8 Stagger instead), every 9 to 6 s |
| How it changes play | you set up, Hale finishes: build for stagger | Hollow sets up, you finish: every heavy attack buys a free finisher |
| Trait (level 5) | Sharp: after 5 s without attacking, his next hit deals half again | Long Reach: enemies he hits are slowed for 2 s |
| Second move (level 10) | Haft Check | Heel |
| Signature | **Headsman:** a small Drop, a long lane with heavy Break | **Hook and Hold:** hooks the biggest enemy near the cursor and holds it |
| Link skill | **Headsman** (break the haft): a charged overhead cleave, 5 times attack, heavy Break | **Gallows Hook** (break the hook): a hook line 480 long that pulls a small enemy in, or pulls you to a big one |

With both out (6 Command, which nobody can reach yet), a Headsman on a target Hook and Hold has caught deals double.

- **Socket** (one, for the pair): **Sentence**: finishers on a staggered enemy deal extra Break damage.
- **Keepsake** (the 30% drop): **Headsman's Coin**.
- **Gear** (each takes one part, salt, hemp, and the weapon and armour a coin):

| Item | Slot | Part | What it does |
|---|---|---|---|
| **The Verdict** | weapon | Split Haft | An executioner's sword: broad, with a squared-off tip, a shape none of his blades has. Heavy attacks deal 25% more to enemies that are staggered, downed, held or slowed. Its L×4 heavy is **The Drop**: the blade goes straight up, holds a beat, and falls along a long narrow lane. It kills small enemies under a quarter health outright and deals 60% more to a staggered or downed one. Bone-white slash |
| **Hangman's Coat** | armour | Stitched Hood | A long dark coat with a high collar and rope-wound forearms; the scarf stays. You can't be grabbed or dragged: when something tries, you take half its damage instead (12 s) |
| **Hangman's Hook** | charm | Bent Hook | A heavy attack on a small enemy drags it to you, and a dragged enemy takes 20% more from your next hit. Big enemies take a little Stagger instead |

- **Feats:** the four standard ones (no potions, under par, two parts, untouched), and **Hook the Headsman**: make
  Hollow's hook catch Hale twice in one fight, and **Both Ways**: win once with each twin left standing. Dominance trick: 5 for each time it happens, up to 10.
- The weapon and coat need a look for each job, like every other piece. The two link skills need a version for each job.

---

# Part B · The Forge Colossus

## B1. The fight on one page

- **What is happening in this room.** A forge built into a cliff was never shut down. The smith is the building, and
  he is still at work. The hunter has walked onto his bench.
- **The question.** "What is between me and that?"
- **The rule.** Hot things hurt and are soft. Cold things are safe and hard. Anything that glows will burn you and
  can be broken. Anything black will shelter you and shrugs off your sword. That goes for the floor, the anvils,
  the metal he pours, and his own two hands.
- **How it explains moves not seen yet.** He does a smith's four jobs, and each is a kind of attack: he heats (the
  furnace), he holds and moves things (the tongs), he strikes (the hammer), and things are quenched (the water).
- **What is its own.** The boss doesn't move. The room does. And one colour means one thing everywhere in it.
- **Where chance comes in.** Which hand he heats, which two branches a pour takes, and where an anvil is set down.
  It can always be read: the hand glows, the gates lift in order, and the tongs show where they're going.
- **What players will talk about.** Running up his arm. Stealing the half-made blade. The hand cracking in the water.

## B2. What changed from the old sketch, and why

| Old sketch | Now | Why |
|---|---|---|
| Hands always hittable | A hand is armoured when cold and soft when hot, and he heats them himself | "Strike while the iron is hot" gives the fight its rule, makes the glow mean something, and teaches aimed break damage at the right moment |
| Bellows: pulls you in, then a flame cone sweeps | **Furnace Door:** heat floods the floor, with cold behind anything solid. The bellows are its tell | Eschar owns fire breathed in then out, Thole owns the sweeping beam, and Ixa is to own wind that pushes |
| Fist Rain: a marching row of circles from both hands | **Draw Out** (one hand hammers along a line) and **Flatten** (both palms) | Marks struck in turn are Eschar's; these two are things a smith does |
| Sweep with cover | Kept, and joined by **Upset**: he knocks your cover across the floor at you | A fight about cover needs a move that punishes camping behind it |
| Act II: the floor breaks into five sinking plates, camera pulled up | Act II: the channels stay full, and the floor is divided for good | Cheaper to build, keeps the camera where the player knows it, and leaves vanishing floors to the Architect |
| Anvils are the only cover | Anvils wear out, and his own pour leaves new cover behind | The player protects cover and also earns it |
| Tongs hand not thought of | The left hand works with tongs: it moves anvils and takes shadows | Two different hands, hammer and tongs, read apart at once. The tongs never hold the hunter: holding you for the blow is the twins' fight |
| Flat rectangular forge floor | A round hearth, the Colossus filling the north third of the wall | The engine's arena is always the round pit |

Kept: the climb, the Forging and the stolen blade, the pour down the channels, the trough and its steam, a hand that
stays down after a slam, the hands as a shadow.

## B3. The model

He is the first boss far bigger than the screen, so most of him is wall. What moves is two hands, a face, and a door.

- **The face** (top of the north wall, about 150 pixels wide). A soot-black iron cowl over the furnace mouth. Two
  small round stoke-holes set far apart are the eyes: lit slits under a heavy brow of riveted plate. The mouth is the
  furnace door with a grate for teeth, set with gaps. Three leaning chimneys of different heights break the top of
  the outline and are never symmetrical.
- **The chest** (below the face): one great round furnace door with a wheel lock. Behind it is the core.
- **Either side of the face:** two leather bellows as big as rooms, built into the wall. They are his breath.
- **The shoulders** are two riveted housings in the wall, at about half past ten and half past one on the round floor.
- **The arms** come out of them: black iron in two long pieces with a joint that shows the heat. Elbows lift up and
  back toward the wall, never sideways across the floor. Where an arm passes over the floor it is drawn see-through in
  fixed steps, and warnings are drawn over it, so nothing on the floor is ever hidden.
- **The hammer hand** (his right, on the west side). A gauntleted fist about 110 pixels across, round a sledge whose
  head is 84 by 56. The hunter is 38 tall.
- **The tongs hand** (his left, on the east side). It holds blacksmith's tongs 180 pixels long. When it sweeps, it
  lays the tongs down and uses the bare edge of the hand.
- **Colours.** Black iron in six tones, nearly all dark, with light only on edges. **One hot colour, used only for
  heat:** white-hot at the core, then yellow, amber, red, dull red, black. It is yellower and brighter than Ashfang's
  red-orange, and is judged on the lit stage beside him and beside Vael's gold. **One cool colour:** the trough's dark
  teal water and its pale steam. The hearth floor is pale firebrick, lighter than his hands.
- **Heat shows in four steps on each hand:** cold (black), warm (dull red in the joints), hot (orange joints, red
  plates), white-hot (yellow-white joints, orange plates, drops of slag falling). The row under his bar shows two
  small hand marks filled to the same step.
- **He has no voice.** The furnace is his breath: a low throb that quickens with each act.
- **Being hit.** Each hand has its own flinch (the fingers splay and the wrist rolls), its own stagger (it falls palm
  up) and its own way of getting up (knuckles first). A countered hand is thrown back toward the wall.
- **Small stories at rest.** He drums his fingers on the floor. He picks up a cold casting, turns it before one eye
  and drops it back in the fire. He taps the hammer on the anvil without thinking, in his rhythm.

**His rhythm.** A smith taps the anvil between blows to keep time. Before the hammer does anything, it taps twice:
ting, ting. Then the blow. Tap, tap, strike is in his sounds, his music and his idle, and it's how every hammer move
is timed.

### Skeleton (built for him)

| Part | How it is built |
|---|---|
| Shoulders | fixed in the wall |
| Arms | two bones each (upper 560, forearm 740), placed by IK from the shoulder to wherever the hand is; long enough to reach the far rim |
| Wrists | bend and turn (two ways each) |
| Hands | a palm 96 by 80, four fingers of two bones and a thumb. Poses: fist, flat, edge-on, gripping a tool, pointing, cupped, palm up |
| Tools | the hammer is locked in the fist; the tongs have one hinge. A tool that is set down or knocked away is the same model lying where it fell, and is picked up hand to handle before it moves |
| Head | tips a little to follow the hunter; the brow plates narrow |
| Doors | hinges on the mouth grate, the eye shutters and the chest door; flaps on the chimneys |

## B4. The arena: the Hearth

The round pit, as a forge floor. Clock positions, with twelve at his face:

| Thing | Where | What it does |
|---|---|---|
| The Colossus | the wall from half past ten to half past one | everything he strikes with comes from here |
| The crucible and spout | twelve, under his chin | where the pour starts |
| **The great anvil** | the centre | cover; where the Forging happens; takes six hits before it breaks |
| **Two small anvils** | half past eight and half past three, a little over halfway out | cover; three hits each |
| **Two moulds** | seven and five, further out | sunken shapes. Poured metal that ends here cools into a block: new cover |
| **Channels** | from the spout to a ring round the great anvil, then four branches: to the two moulds, and to drains at nine and three | where the metal runs |
| **The quench trough** | along the rim from half past five to half past six, fed by a water wheel in the wall behind it | water: clears Burn, and turns anything hot to steam |

Tool racks, chain hoists and the wheel are built into the wall. Obstacles are low: an anvil is waist high.

**Cover has health, and it shows.** A cracked anvil looks cracked and rings duller when tapped. A block cast in a
mould takes two hits.

## B5. Heat (the rule, with numbers)

| | Cold | Warm | Hot | White-hot |
|---|---|---|---|---|
| Damage a hand takes | 30% | 60% | all of it | 130% |
| Part damage it takes | half | normal | 1.5 times | double |
| Stagger it takes | normal | normal | 1.5 times | 1.5 times |
| Standing against it | safe | safe | Burn | Burn, faster |
| Its blows leave | nothing | nothing | burning floor for 6 s | burning floor and drops (below) |
| As cover from the Furnace Door | yes | yes | no | no |

- **He heats his hands on purpose.** One hand goes back into the furnace mouth for about 2.5 s and comes out
  white-hot. While it's away the other hand works alone: a breather, and a time to hit the one that's left.
- **A hand cools one step every 5 s,** so it's soft for about 15 s. The Furnace Door warms both by a step.
- **Burn** (on the hunter, shown over his health): up to five marks, each a small loss a second for 4 s. It can't
  take the last point of health. Standing in the trough clears it.
- **Drops** are this fight's following hazard: while a white-hot hand is raised over the floor, slag falls from it
  onto where the hunter stands, marked for 1.2 s. None while a hand is down.
- **The quench.** Anything hot that goes into the trough bursts into steam and goes cold at once. A hot hand that
  slams there **cracks**: it loses a quarter of its part health on the spot. The steam cloud lasts 5 s and is drawn
  see-through; inside it he can't lock his aim, so his blows go where he last saw you. The warnings still show.
- **Hits sound different.** A cold hand clangs (it joins `STEEL`). A hot one thuds and hisses. The damage numbers
  agree with the sound.

## B6. The moves (15)

Range is measured from the wall, since he is the wall: near the wall, mid-floor, or the far rim.

### The furnace (heat)

| Move | Tell | Shape | Answer | Twist |
|---|---|---|---|---|
| **Furnace Door** `door` | the bellows heave twice, then the chest door's wheel turns with three clacks, the seam brighter at each, 1.6 s | the whole floor for 2.2 s, **except the cold behind anything solid**: an anvil, a block, or a hand that is cold or warm | get behind something | it adds Burn twice a second, warms both hands a step, and re-lights any channel that was cooling |
| **Stoke** `stoke` | one hand draws back into the furnace mouth | none | hit the other hand | it comes out white-hot |

### The hammer hand (strike)

| Move | Tell | Shape | Answer | Twist |
|---|---|---|---|---|
| **Hammer Fall** `fall` | two taps on the nearest anvil, the hammer lifts out of sight, and its shadow grows on the floor, 1.0 s after the taps (about 1.5 s in all) | a circle 150 wide where you stand (locked 0.35 s before), then a ring out to 330 | leave the circle, then dash the ring | cold: the hand rests there 0.9 s, so hit it. **On an anvil:** no ring; the anvil rings like a bell, the hand bounces and hangs open for 1.6 s, and the anvil cracks |
| **Draw Out** `draw` | hammer held low and level, the brow lifts | four blows marching in a row from the wall toward you, 0.8 s apart, each next one faint; **blue flash** on the fourth, which aims again | step out of the row; counter the fourth and the hammer springs back into his own face: the eyes shutter for 3 s and the hand drops | Act II: six blows, and the row bends after you |
| **Upset** `upset` | the hammer swings low and sideways to hover behind an anvil or block, like lining up a croquet stroke; the lane lights, 0.9 s | the anvil skids across the floor along a lane 80 wide and stops at the rim | step out of line with the hammer | your cover is now somewhere else, and has one more crack |
| **Long Cut** `cut` | only if he finished the blade (B7): the blade is laid flat on the floor and drawn back | a lane across the whole floor from the wall through you | step off it | |

### The tongs hand (hold and move)

| Move | Tell | Shape | Answer | Twist |
|---|---|---|---|---|
| **Sweep** `sweep` | lays the tongs down; the hand turns edge-on at the east wall, thumb up, and scrapes a line of sparks, 1.4 s | the floor, swept west in about a second, as far as his fingertips reach: 85% of the way out | stand behind cover (the hand rides up over it and comes down after), or be on the far rim past his reach | each sweep cracks the cover it rides over. He lifts his other hand out of the way first |
| **Nip** `nip` | the tongs cock open over you with a glint; **blue flash**, 0.6 s | a circle 70 wide where you stand | dash out, or counter: the tongs are knocked from his grip and clatter away, and the hand is bare and stunned until he fetches them | a miss bites the floor and sticks for a second |
| **Take** `take` | the tongs open over a shadow or over an anvil, 1.0 s | none for the hunter | hit the tongs hand to make it let go | a taken shadow is dropped in the trough and re-forms late. A taken anvil is set down somewhere less useful. This is how he punishes shadows left alone |
| **Crucible Pour** `pour` | the crucible swings out over the spout, and the gates along the chosen channels lift one after another with a clack each: the order they lift is the order it runs, 1.4 s | a pulse of metal runs the main channel, the ring, then two of the four branches | cross each channel after the pulse has passed | channels burn for 4 s afterward. A pulse that ends in a mould cools into a block in 6 s: cover you were given for staying out of its way |

### Both hands

| Move | Tell | Shape | Answer | Twist |
|---|---|---|---|---|
| **Flatten** `flat` (Act II) | both palms rise and two hand-shaped shadows spread side by side, 1.5 s | most of the near and middle floor, in two overlapping hand shapes | the far third, or the narrow gap between the thumbs | both palms lie flat for 1.2 s afterward |
| **Flick** `flick` | answer to greed on a hand: the fingers curl, with a growl of iron and a red ring, 0.45 s | a short cone off the fingertips that throws you back | stop hitting when the fingers curl | |
| **Close** `close` | answer to greed: the hand you're on starts to shut | a circle on the hand itself | step off | |
| **The Forging** | see B7 | | | |
| **The climb** | see B7 | | | |

## B7. The two big moments

### The Forging (the stagger check, at about 62%)

He is making himself a blade, and the player can take it from him.

1. The tongs lay a glowing ingot on the great anvil.
2. The hammer taps twice and strikes, three times over about 6 s. Each strike sends a ring across the whole floor
   from the anvil (dash through it). Between strikes the tongs turn the ingot.
3. The stagger bar is over the hammer hand, which is hot from the work, so it takes everything you give it.
4. **Broken:** the ingot splits. Half of it skitters across the floor, still glowing. Pick it up: your weapon has a
   molten edge for 20 seconds (more damage, and its hits burn). This is the player-caused showpiece.
5. **Not broken:** he quenches the blade in a burst of steam and fights on with it in his hammer hand. Every
   hammer-hand shape reaches a quarter further, and he gains Long Cut. Nothing else changes, so a player who fails
   the check gets a harder Act II, not a different fight.

### The climb

Each hand has its own stagger bar, which fills half again as fast while the hand is hot.

1. A staggered hand falls palm up and lies flat for 6 s.
2. Run onto it. The game carries you up the forearm and the upper arm (about 2 s; you can attack as you go).
3. At the shoulder the camera lifts to the wall and his face fills the screen. For 4 s you can hit the face (head
   hits count half again) and, from here only, the chest door.
4. He shakes you off. You land on your feet in the middle of the floor.

The music changes while you're on the arm (B10). This is the burst window that mastery earns.

## B8. Acts

- **Act I, the Shift (to 62%).** One idea at a time: Hammer Fall; Sweep; Furnace Door; Stoke, and the first hot hand;
  Nip; the Pour; Draw Out; then pairs. It ends with the Forging.
- **Act II, Tempering (to 28%).** The hearth cracks along its channels and **they stay full**: the floor is now four
  wedges and a middle ring, with four stone gate-covers as the dry crossings. A dash clears a channel, so crossing
  costs a dash or a detour. Each wedge has cover of its own. The Pour now runs two pulses and spills a little either
  side. Upset and Flatten arrive, hands are hot more of the time, and he has the blade if he finished it.
- **Act III (from 28%).** In the sealed file.
- `slow` is set after the eighth set of Act I and the tenth of Act II.

## B9. Parts, counters, shadows

**Parts** (one for each piece of gear):

| Part | Where | Breaking it | Feeds |
|---|---|---|---|
| **Knuckle plate** (2,400) | the hammer hand | his blows lose their ring, and Draw Out is three blows. Teaches **Forge Fist** | the weapon |
| **Tongs jaw** (2,000) | the tongs hand | his grip goes: Sweep reaches 70%, and whatever he Takes is dropped after a second | the charm |
| **Chest door** (2,200) | reached only from his shoulder, on a climb | it hangs open: the Furnace Door lasts 1.2 s, not 2.2, and the core takes more in the last act | the armour |

Parts take half damage from a cold hand and double from a white-hot one, so the fight teaches when to aim as well as
where. **Old wound:** a tongs jaw left on a rack in the gate.

**Counters (blue).** Nip, and the fourth blow of Draw Out.

**Shadows.** They fight whichever hand is nearest and hit cold iron no harder than the hunter does. Sweeps catch any
shadow not behind cover, and Take removes one. **Alone:** the anvils and cast blocks are the only cover, so guarding
them and letting the pour reach the moulds both matter.

**Showpieces:** the climb; stealing the blade (player-caused); the hand cracking in the trough (player-caused); the
hammer ringing off an anvil (player-caused); and one more in the sealed file.

## B10. Sound and music

**Sound:**

| | Sounds |
|---|---|
| Hammer | **two taps** (a high ring, duller on a cracked anvil); the fall (a deep boom and a ring); on an anvil (a huge bell) |
| Tongs hand | the sweep (stone grinding, moving east to west); tongs snapping; tongs clattering away |
| The furnace | bellows (two leather wheezes); the wheel lock (three ratchet clacks); the door (a roar); the throb under everything, faster each act |
| The pour | gates clacking in order; a thick gush and hiss; **cooling ticks** as metal goes dark |
| Water | steam bursting; the quench crack (a sharp ping, then hiss) |
| Him | stone groaning when the head turns; fingers drumming; no voice |
| The hunter | hollow clangs underfoot on the climb; a clang on cold iron, a thud and hiss on hot |

**Music.** The weight of the beasts (rule 12 of the rework), with his rhythm in it.

| Song | Plan |
|---|---|
| `boss-colossus` | C harmonic minor, slow (about 60), with the Neapolitan before each cadence. **Tap, tap, strike** is the pulse: two high anvil notes as a pick-up into a huge downbeat (bass drum, tuba, a low piano octave, a tubular bell), with a great deal of room between. One long tune like a work song on horns and trombones in unison over a string pedal; men's choir doubling the brass |
| the rise | a build: the low end drops out, the taps close up, brass climbing |
| `boss-colossus-2` | up a half step, about 76; the taps double; full choir; violins high and trembling like heat; the hunter's call once |
| on the arm | a brass line added over whatever is playing while the hunter climbs (the Shadow of the Colossus idea in `music-research/phase-changes.md`), if the engine can switch one layer on and off |
| `gate-forge-hush`, `gate-forge` | a drone on C, his three-beat pattern heard from below, louder each floor; then driving, with struck metal |

## B11. The gate: the Sunken Forge (level 18)

| Floor | Shape (new) | What it is | Nearest existing shape |
|---|---|---|---|
| 1 | **delta** | fans out from the door into several ways and draws back together at the portal | `runs` (two ways, not a fan) |
| 2 | **cog** | a ring of rooms round a shaft that can't be entered, with dead-end rooms like teeth on the outside; the portal is on the ring | `cloister` (its portal is in the middle) |
| 3 | **bellows** | two clusters of rooms, each with loops inside, joined by one narrow throat | the yard's `pens` (those are cells round a yard, with no loops) |

**How it rises:** heat. Floor 1 is a cold forge with black channels and one furnace alight. On floor 2 the channels
run dull red and hammering comes up from below. On floor 3 the channels are bright, every furnace is lit, and dust
falls from the roof in time with his taps and blow.

**Enemies.** Slag Imps and Bellows Golems are already in the game. Two new ones:

| New enemy | What it does | What it teaches |
|---|---|---|
| **Hauler** | carries an ore block on its back; killing it leaves the block on the floor for a while | solid things are cover |
| **Sledgeman** | a forge hand with a sledge: two taps on the floor, then a slam with a ring | tap, tap, strike |

(The old sketch's name "Ingot Bearer" would clash with the Long Stair's Bearer.) Material: **Clinker**.
**Lost party** (a suggestion): the Collier party, a memory called **Last Heat** (after 5 s out of a fight, your
next heavy attack burns), and a title.

## B12. What he gives

| | The Forge Colossus |
|---|---|
| Shadow | artillery, cost 5: two hands of black flame that rise from the floor where they're needed, with no body |
| Basic move | a small Hammer Fall |
| **Bond** (as lead) | **Strike While Hot:** enemies you hit with a skill are heated for 5 s. A heated enemy takes 15 to 30% more from heavy attacks and double part damage |
| How it changes play | skill first, then the heavy attack: it makes the player time his break damage, as the fight did |
| Trait (level 5) | Shelter: enemy shots and sweeps stop at his hands, so standing behind them is cover |
| Second move (level 10) | Sweep |
| Signature | **Hammer and Anvil:** one hand rises under the target and the other comes down on it |
| Link skill | **Forge Fist** (break the knuckle plate): a shadow hand slams at the cursor, 6 times attack, Break |
| Socket | **Tempered:** three finishers in 10 s heat the blade, and light attacks burn for a short time |
| Keepsake | **Cold Ingot** |

| Item | Slot | Part | What it does |
|---|---|---|---|
| **Unfinished Blade** | weapon | Knuckle Plate | A rough black blade with an unground edge. It heats as you fight: each hit adds heat, ten to full, and being hit cools it. The glow climbs the blade from the hilt, so the sword is its own gauge. When hot, heavy attacks burn. Its L×4 heavy is **Quench**: he drives the blade into the floor and all its heat goes out as a ring of steam, up to double damage |
| **Slag Plate** | armour | Chest Door | Plates of black scale. Burning floors and Burn can't hurt you, and standing on a burning floor heals a little |
| **Cold Iron** | charm | Tongs Jaw | Within 120 of a wall or an obstacle, you take 15% less damage |

**Feats:** the four standard ones, and **Thief:** break the Forging and land a finisher with the stolen edge.
Dominance trick: 5 for each hot hand cracked in the trough, up to 10.

---

# Part C · Building them

## C1. What the engine needs

`G.boss` holds one body today, and the arena is always the round pit. Both fights need the same new thing, so it is
built once, with the twins:

- **A boss made of several bodies.** One boss object owns a list of bodies, each with its own place, facing, rig,
  stagger bar and hit test. Health is shared. `takeHit` goes to the body that was struck; `partAt` and `jar` know
  which body a part is on. Everything that assumes one position (the camera, shadow targeting, `Path.bossClear`,
  depth sorting, the 10% aim at shadows, the Arise scene) asks for the list, which for every other boss is just
  itself.
- **Who has the floor.** Sets name which body acts. The others follow a standing order (go to the far side; prepare).
- **For the twins:** the rope (through a ring, with a live state), the bar that burns from both ends, and squad
  targeting (lead on the hunter's target, the rest on the other body).
- **For the Colossus:** bodies fixed to the wall, IK arms drawn see-through over the floor with warnings on top, heat
  as a state on hands, floor and objects, cover that casts cold wedges, cover with health, the channels, and the
  guided climb.

Everything else is the usual list for a new gate boss: `BOSSES`, the fight table, `RANGES` and rests, `BLUE_NOW`,
`answers()`, `status()`, parts and materials, `GATES` and three new floor shapes each (in `dungeon-gen.js` and
`tools/dungeons/gen.js`), `ROADS`, new enemy kits, `SHADOW_DEFS`, `BONDS`, `TRAITS`, `SIGS`, `SKILLS`, `RING`, gear
and its looks for each job, `LOST` and `WOUNDS`, the Arise hooks, the bestiary, `ROLL_ORDER`, `AGAIN_ACTS`, home
talk, four songs each and `GATE_KEY`, sounds, first-time tips (the two-ended bar, Sharp and Noose ready, hot and
cold, the climb), a `CHANGES` entry, `?lab=`, and the quick check.

## C2. The order (the one that worked for Chiyo, Eschar and the serpent)

For each boss, nothing moves to the next step without the user's word:

1. **The sprites alone**, in their own viewer: outline, colours, all facings, idle and walk. Options shown side by
   side where the look could go two ways (hood shapes; hand and tool sizes). Expect a few rounds.
2. **Skeleton checks:** the measures in A3 and B3, from several sides.
3. **Every move as a GIF**, each checked against `vfx/sheets/bosses/` so no shape repeats.
4. **"Build it":** the fight, the room, the sounds and the music together (rule 17), then bot fights (24 or more),
   the counter test, the boss AI test and the quick check.
5. **The gate, the rewards and the Red version** follow once the fight has been played.
6. Nothing is pushed without a go-ahead.

The twins come first, with the several-bodies work. The Colossus follows and reuses it.

## C3. Checked against the rules for every boss

| Rule | Hale and Hollow | Forge Colossus |
|---|---|---|
| 1 Its own idea | two bodies and a rope through a ring | heat as a state on everything in a room |
| 2 Its own moves | see C4; the Warden's ring by chain length, Thole's sweeping line and the serpent's weapon pass were all taken out | see C4; Eschar's breath, Thole's sweep and struck-in-turn marks were all taken out |
| 3, 4 Tells never hidden, no words | the lit rope, the lit eye, the whetstone, the knot, the axe at three heights | heat colour, two taps, three clacks, gates lifting in order; arms drawn see-through |
| 5 No logic puzzles | "watch the rope" is a habit, not a puzzle | "hot is soft, cold is cover" is how iron behaves |
| 6 A learnable dance | fixed set lists; who is targeted reacts | the same |
| 7, 8 Next strike only; overlaps as seasoning | one twin has the floor; marked overlaps only | one hand at a time through Act I |
| 9 A check you want to stop | the Sentence | the Forging |
| 10 Big moments take time | Quarter 4.05 s (three slams), Stripes, the Sentence 4.5 s | the Forging 6 s, the climb |
| 11 Two showpieces, one player-caused | A10 | B9 |
| 12 The place matters | the rings and the block; the ring moves at the turn | the whole room; the channels stay full at the turn |
| 14 Climbs to the last of the rank | harder than the serpent | harder than the twins |
| 15 Skill, not stats | no check needs gear | cold hands slow a kill but never wall it: he heats them himself |
| 16 With or without shadows | A10 | B9 |
| 17 Sound, music, arena from the start | A4, A11 | B4, B10 |
| 18 Par and marks | par in section 2; Sharp, Noose ready, Snared, Hooked | par in section 2; hand heat, Burn |

## C4. The shape ledger (to replace both rows in `03-bosses.md` once approved)

| Boss | Owns |
|---|---|
| Hale and Hollow | a rope run through a ring, so every pull ends at one place; a blow that comes down a line the other body laid; a hook that can catch his own brother; one health bar burning from both ends; a twin who readies something when left alone; one body vaulting off or thrown by the other; an axe thrown to one body and slung back on a curve; one body hauled out of trouble by the other; a rope cut by the brother's own axe; a rope carried tight between two running bodies; stripes laid by a rope turned between two bodies; cuts along a line he scored first |
| Forge Colossus | heat as a state on hands, floor and cover (hot hurts and is soft, cold shelters and is hard); heat flooding the floor from the wall with cold behind anything solid; a blow that rings off cover and leaves the hand open; cover knocked across the floor at you; channels running in the order their gates lift, leaving cover where they end; a hot hand cracking in water; the arm climb; a half-made weapon stolen from the boss |

Notes this leaves for later bosses: Ysolde's light must move and be about stillness (the Colossus has the fixed glare
with cold behind cover); Ixa keeps wind that pushes; the weapon swap is the twins' only in their Red Gate.

## C5. What isn't known

- Two bodies at once is new for this engine. How the pair chooses where to stand will need the most testing.
- Whether the yard reads clearly with a rope, two bosses, the hunter and a squad on screen. The rope's light is the
  thing to get right first.
- Whether the Colossus's amber reads apart from Ashfang's red-orange on the lit stage.
- Whether see-through arms over the floor look right, and how the climb feels in hand.
- Every number, name and reward here is a suggestion. Music and sound are plans, unheard.

# 08. A different Arise for every boss

From the user's note of 2026-12-03: "I think the Arise scene overall could be much, much cooler too. Can we try making a
unique Arise for each boss? Maybe sometimes they try to resist/show resistance idk what would be best?"

**Status: built on 2026-12-03 after "yeah go build" (holds as recommended). Not committed or pushed. Awaiting play.** See section 7.

## 1. How it works today

Every boss gets the same scene. He walks over and holds out his hand, black flame climbs the body, and a line of shadow
runs from his hand into it. If there's a chance, he pulls twice and nearly has it, and the third pull hangs. Then the
word ARISE lands and the shadow stands up, or the body tears free, throws him back and burns away to ash.

Each boss already has its own shadow that stands up (its pose and its sound when it rises). The rest is shared: the pulls,
the timing, the way it breaks free, the way it rises. The struggle is also staged. The result is rolled when the boss
dies and saved at once, so closing the game can't change it. The pulls are the same whether it was a 90% chance or a 10% one.

## 2. The idea: the shadow has a will of its own

Each boss resists **in its own way**, and **how hard it fights shows how close it was.**

- **It comes willingly.** A sure raise (it's already his and comes back at a higher grade), or a win by a wide margin. No
  struggle: it answers, in a way that fits it.
- **It fights back.** A close call either way. The boss throws its own resistance at him two or three times, each one built
  from its fight (Ashfang snaps at the line, the Bell Warden tolls it loose). Each one is a beat he has to hold through.
- **It breaks free.** A loss. Each boss escapes in its own way, not the same tear and fall to ash every time. Every refusal
  leaves a scar (that stays), and it **remembers him**: the next attempt at that boss opens differently (section 4).
- **It rises.** A win. Each boss becomes his in its own way, ending on ARISE.

So "sometimes they resist" happens on its own: easy wins are calm, near misses and near losses are fights.

## 3. Should the player take part? (the one question to decide)

**Recommended: yes, a little.** During "it fights back", each surge from the boss gets a short warning in its own style
(like a move in the fight). Press **F** as it lands to hold the line. Each hold adds a few percent (about +4%, so three holds
add about 12%). The player who reads the boss well gets a real edge.

How that keeps saves honest: the dice are still rolled and saved as the boss dies. The scene only adds the holds before
comparing. Quit in the middle and it counts with no holds. Willing raises have no surges, so nobody has to press anything
there. Losses can still happen with every hold, so a refusal never feels like the player's fault alone.

The other choice: **just watch.** The scenes are the same, but the holds play out on their own.

## 4. Each boss

The secret moments in the fights (entrances, phase changes, last acts and endings) stay untouched. These scenes start
after the result screen's hold of F, as today.

| Boss | It fights back | It breaks free | It rises |
|---|---|---|---|
| **Ashfang**, the Kennel Alpha | Snarls and **bites the line**, shaking his head like a dog with a rope; his pack's shadows circle and yelp | Snaps it clean through, backs off with hackles up, and **howls**, and the howl blows it to ash | Drops onto his belly, then rolls up into a stand at the hunter's side; **howls**, and every wolf shadow in the squad howls back |
| **Vael**, the Oathless | **Plants his sword** in the floor and holds the hilt; each pull drags him a step, his boots gouging the stone | **Breaks his blade over his knee** rather than kneel; the halves fall, then he crumbles | **Kneels and offers the sword hilt-first**; the hunter's hand closes on it and it turns black: a new oath |
| **The Bell Warden** | **Tolls his bell**: a ring of sound that knocks the line slack, louder each time | One last toll that **cracks the bell**; the sound goes on after he's gone | His bell rings once **backwards** (the sound drawn in, not out), then his shadow bell hangs silent (already true today) |
| **Matron Silk** | **Wraps the line in silk** and reels it in: a tug of war, her legs braced | Cuts the line and **drops away on a thread** into the dark above | Climbs down a black thread, slowly, and **lays her legs over the hunter's shadow** as if to keep him |
| **Thole**, the Unyielding | The name says it: he **will not bend**. He stands, and each pull pushes him back, his armour grinding | Stands to his full height with his back to the hunter and **falls forward, unbowed** | **Never kneels.** He rises, turns, and **stands beside the hunter** facing the same way |
| **Chiyo** | Her rule: **"it isn't over until the sword is home."** She half draws, and each pull is her steel against his | She **draws fully and cuts the line**, then dissolves into blossoms | **The sword goes home.** She sheathes, slowly and for the last time, and the click is the moment she's his |
| **The Living Sheath** | **Coils around the line** and squeezes; the line creaks like a rope | **Sheds its skin**: he's left holding an empty skin while it slides away under the floor | He draws its shadow out **like a blade from a sheath**, then it **winds up his arm** and into his shadow |

Eschar and Rourke are promotion and exam bosses and can't be raised today, so they have no scene. Tell me if you want that changed.

**It remembers him (each refusal):** the next attempt opens differently. Ashfang growls before the flame starts, Vael's
sword is already planted, Chiyo is already half drawn, and so on. The scars over the name show how many times.

## 5. Shared for every boss

- **The setting:** the room fades into the boss's own colours and light (the kennel's embers, the chapel's water, the
  garden's moon) instead of the same dark.
- **The line:** it stays black fire with violet edges, and now it reacts. It goes slack, snaps tight or frays with each surge.
- **The word:** ARISE still shows as he pulls. It shakes with each surge, breaks on a loss and lands on a win. On a win it
  takes the boss's colour as it fades.
- **His pose:** his hand stays out, and he braces (feet set, coat blowing) on each surge, and steps back if it nearly gets free.
- **Length:** willing about 4 s, a fight 6 to 7 s, the same as today or a bit longer. Cutscene options keep a sped-up choice.
- **Pixel art only,** like everything else.

## 6. Build order (once approved)

1. The shared part: margins and the three kinds of scene, surges and holds (if wanted), the boss's setting, the line reacting.
2. **Ashfang first** (the first boss everyone raises), with before/after GIFs for each result, sent for feedback.
3. Then the others one at a time, each with GIFs: Vael, the Bell Warden, Matron Silk, Thole, Chiyo, the Living Sheath.

## 7. What was built (2026-12-03)

- **Shared (js/boss/arise.js):**
  - The roll is saved at death, with the margin. Scenes are willing (sure, or won by 15 or more) or fight.
  - Three surges, each with a 0.62 s warning. F (a fresh press, not the held F from the prompt) within 0.26 s before to 0.14 s after the landing holds it; earlier slips.
  - Each hold adds +4%. A saved refusal that the holds turn into a win is corrected in the save (`flipArise`); quitting keeps it as saved.
  - On screen: a stone F key with a frame closing on it, HELD / SLIPPED, three marks for the surges, and the word shaking on each surge.
  - The line frays on a slip and flashes on a hold. The scene is tinted the boss's own colour. The prompt explains the holds.
  - Floor rings and cracks now show in the scene; they never drew before.
  - Each boss's own flame stops once the fight starts.
  - The boss's hooks are listed at the top of the scene section.
- **Each boss:**
  - **Ashfang:** bites the line and shakes it, with the hunter's wolves' eyes circling in the dark. Refusal: bites it through, backs off, howls himself to ash. Win: down on his belly, to heel, howls, and the wolves answer.
  - **Vael:** holds Vigil planted, and the point scores the floor as he is dragged. Refusal: holds it level at the hunter, snaps it over his knee, and the blade falls. Win: kneels, Vigil raised overhead hilt-first, and the halo relights with violet fire on the blade.
  - **The Bell Warden:** tolls (bronze rings, bigger each time). Refusal: a last toll cracks the bell, and echoes go on after he's gone. Win: bows, lifts it, and the rings come in instead of going out.
  - **Matron Silk:** reels the line in with her front legs, and silk winds along it. Refusal: bites through and goes up a thread into the dark. Win: up one thread, down another behind the hunter, her front legs over his shadow.
  - **Thole:** stands upright and gives nothing; he is dragged with sparks, or takes one step back. Refusal: turns his back and falls forward like a statue. Win: walks to the hunter's side, faces the same way, and lifts his sword.
  - **Chiyo:** half draws, her steel against the pull. Refusal: draws fully, cuts the line and goes to blossom. Win: one last slow sheathe, the click, then a bow.
  - **The Living Sheath:** coiled tight on the line, which creaks. Refusal: sheds, the hunter holds the empty skin, and it slips away under the floor. Win: drawn out toward him in one pull, coils at his side and hisses.
- **Remembering him:** after a refusal, each boss's next scene opens already resisting.
- **Tests:** tools/arise/film.html (`?gate=&mode=sure|calm|won|lost&press=1,e,0&grudge=`), film.py (GIF and sheet), with GIFs in tools/arise/shots.
- **Checked:**
  - All 7 bosses in all 4 cases (sure, calm, won, lost) run with no errors.
  - The real game loop (the prompt, holding F, the scene, then the results) worked in the boss lab with saving switched off. Held, slipped and held turned a saved refusal into "ASHFANG RAISED AT ELITE GRADE".
- **Not checked:** sound in the real game, and how the timing of F feels in hand.

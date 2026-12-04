# 10 · New moves and names for the four early bosses

The user (2026-12-04): "Let's develop new moves and move names for the earlier bosses entirely. More creative, taking some
inspiration from the other fights. dont copy moves but make them thematically fit."

**Status: all four bosses' moves are built (Ashfang v0.34.0, the Bell Warden v0.35.0, Matron Silk v0.36.0, Vael v0.37.0;
2026-12-04; see 04-build-order.md). All four are pushed.** Each new move needs its own animation, warning, hit shape, range tag and
greed rule, so they should be picked (or changed) before they are built. Every one is new to its boss and is not a copy
of a later boss's move; what is borrowed is the *kind* of idea the later fights use (the arena changing, a hazard that
follows, a grab, a move that reads your shadows, a move that punishes greed).

Rules kept from earlier feedback: nothing that strobes or pops, bigger warnings rather than more health, each boss keeps
its own skeleton, a broken part changes the move, and every move ends somewhere that makes sense (through, round or
behind; inside a body only for grabs and pins).

## 1. Ashfang, the Kennel Alpha
What he is about: the chain he broke, the cages, his pack, the fire in his mane.

Names for what he has now: Kennel Bite (snap), Worry (three bites), Cinderfall (pounce), Bar-Breaker (charge), The Long
Run (five charges), Throat Lunge (the blue one), Open the Cage (call), Circling Hunger (stalk), Off the Bars (rebound),
Shaking Embers (shake), Scorn Kick, Hackle Blaze.

New moves:
1. **Choke Chain.** He still wears a length of kennel chain. He takes it in his jaws and whips it round low. It hits a
   wide band at the chain's length; close in under him is safe. Hind leg broken: he can't brace, and the band is shorter.
2. **Run the Bars.** He runs the pit wall dragging his claws along the cage doors. Sparks pour off the bars and the outer
   ring of the pit burns for 6 s, so the fight moves to the middle. A cage he was buried in earlier is bent and throws no
   sparks: a safe gap you made yourself.
3. **Pack Law** (Act II on, with wolves out). One short bark. Every Fangling in the room marks a lane at you and they go
   together; he comes last, down the one gap left. Kill the wolves first and it is only him.
4. **Jaw Lock.** A pounce that pins: he lands on you and holds. Press any attack to break out, and a shadow that hits him
   frees you at once. Fang broken: he can't hold on, and it is only a knock-down.

## 2. The Bell Warden
What he is about: the hours, the drowned bells under the floor, the chain, the water.

Names for what he has now: First Hour and Three Hours (the tolls), Long Swing, Close Swing, Bare Knuckles (the jabs),
Shoulder Through (rush), The Peal (blue), The Long Cast and Hauled Home, Skipping Bell (skim), The Drowned Answer, Paying
Out and Drawing In (the whirls), Clapper in Hand (the mace cuts), Bell Bash (blue), Midnight.

New moves:
1. **Slack Water.** He drives the bell mouth-down into the water and holds it there. The water draws in toward him and
   pulls you with it; then he lifts, and it goes out again as one wave. Dash through the wave.
2. **Quarter Hours.** Four short tolls, turning a quarter each time. Each rings one quarter of the floor, clockwise,
   each a little sooner than the last. The safe place is always the quarter that has just rung.
3. **The Drowned Choir** (Act II). The bells under the floor ring in a row that marches across the nave like a tide,
   with gaps in it. He walks behind the row, swinging, so you choose a gap and meet him.
4. **Chain Line.** He casts the bell past you and leaves the chain lying taut across the floor, then heaves it sideways:
   the chain sweeps half the room. Stand on his side of it, or dash over it as it comes. Reel broken: the chain is slack
   and sweeps slower.

## 3. Matron Silk
What she is about: silk, keeping what she catches, her brood, eight legs.

Names for what she has now: Needlework (the stabs), Guy Line (spit), Reel In (pull), Mother's Kiss (bite), The Dart
(blue), Out of Sight (drop), Pluck, Cast Net, Barbs, The Brood, Needle Cage, Venom Rain.

New moves:
1. **Cradle.** She wraps one of your shadows in a hanging sac and hoists it out of the fight. A single marked thread
   holds it up: cut the thread and it drops free. With no shadows out she wraps you (a grab: break out).
2. **Tightrope.** She strings one taut line across the arena and runs along it over your head, stabbing down along it.
   Then she plucks it and both ends snap inward. The line itself is the warning.
3. **The Loom.** She backs away laying four threads side by side, then darts across them. Where her path crosses each
   thread, it hits. What is left is a grid of slow silk with clear squares between.
4. **Empty Dress** (Act III). She leaves her shed skin standing where she was and it "winds up" a stab that never comes;
   the real one is above you. The skin's eyes are dark. That is the tell.

## 4. Vael, the Oathless
What he is about: oaths kept and broken, the planted swords, kneeling, his vigil.

Names for what he has now: the chain cuts become Oath of One to Oath of Five (by swords lit), The Held Breath (late),
Crossed Vows, Drawn Through (the dash), Last Word (blue), Witnesses (the sword fans and spokes), Step Aside (slip),
Shears, Arm's Length (measure), Gallows, Under the Flagstones (erupt).

New moves:
1. **Sworn Circle.** He cuts a wide duelling ring into the floor round both of you. Its edge burns, and inside it his
   chains come quicker. It ends after 10 s, or when either of you has landed three hits.
2. **Broken Word.** He starts a cut and stops it halfway, then cuts from the other side. The tell is honest: his off hand
   opens before the true one. It punishes dodging at the first twitch.
3. **Borrowed Blade.** He pulls one of the hall's planted swords and throws it. It stands where you stood. Later he calls
   it home, and it flies back to his hand through whatever is between. Up to three can be out.
4. **Kneel.** He kneels, sword point down, as you found him. Every hit you land while he kneels is counted, and when he
   rises he gives that many cuts back in a fan. The rise flashes blue, so the answer to greed is a counter.

## 5. What it would take
About one build for each boss: four animations and fight moves, range tags and greed answers, the Watch list, a test
page that calls each move, and a pass over its acts so the new moves appear in the right places. Suggested order:
Ashfang first (he is the tutorial boss now, so Jaw Lock and Choke Chain also teach break-outs and "close is safe").

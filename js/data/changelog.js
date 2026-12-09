'use strict';
// What changed in each version, newest first, for the WHAT'S NEW window (ui/news.js). The user (2026-12-05): "a changelog
// in game style could be cool". Plain words: what it does, never flavour. Nothing about a boss, gate or item the player
// hasn't met: a line can carry a test, [text, s => shown], and is left out until it's true.
// Every new version gets an entry here, in the same commit.

const CHANGES = [
  { v: '0.99.12', name: 'Tougher Bosses', lines: [
    "Every boss has more health, more the further you go: the first gate boss has 1.25 times what it had, the next 1.75 times, rising to 3 times by the end of D rank and staying at 3 times after that.",
  ] },
  { v: '0.99.11', name: 'Tidy', lines: [
    "Housekeeping only: old code nothing used is gone (the stone Measure exam, Thole's unused second pair skill), and a few picture stores that only grew are emptied once full, so a long session uses less memory.",
  ] },
  { v: '0.99.10', name: 'Safer Saves', lines: [
    "The save from before each session is kept as a backup. If your save can't be read, the backup is loaded and you are told, and the broken one is kept, not written over.",
    "If the browser refuses to save your progress, you are told at once, and pointed to OPTIONS > SAVE to copy a save code.",
    "A fight in the boss lab never saves anything.",
  ] },
  { v: '0.99.9', name: 'Fewer Moves', lines: [
    "Vorn's five raid attacks (the mirage, the abyss, the slice, the wake and the rush) and three of his swords (Sheathed, Ribbon and Hundred) are Red Vorn's only now.",
    "Hollow fights on his own with 7 moves instead of 11: Loops, Grit, Tacks and the knife are gone.",
    "The Bell Warden's Cast and Close and Through and Round are no longer listed apart in WATCH: they are his cast and his rush with a short swing after.",
  ] },
  { v: '0.99.8', name: 'One Part Each', lines: [
    "Each boss leaves one kind of part instead of one for each part you can break: break any part of it and win, and you get one for each part broken. Which part you break still matters in the fight. The Ronin General's sword binding stays its own.",
    "Recipes that asked for two of a boss's parts ask for two of its one part. Parts you already had are kept, one for one.",
    "The chest groups what you have by gate, with a count for each.",
  ] },
  { v: '0.99.7', name: 'Fewer Bonuses', lines: [
    "Fight grades no longer add to your stats. They stay as your best with each boss, and S or better still adds to the chance to rise. A save from before gets stat points back: 1 for each S, 2 for each SS, 3 for each SSS.",
    "Tempering's Tempered (+2 to every stat) and the Umbra tree's Twin Versions (both versions of a skill at once) are gone. Their talent points come back.",
    "Shadows no longer each give a different Aspect. Every shadow in the squad gives a TIER BONUS to every stat: +1 at Common and Elite, +2 at Knight and Commander, +3 at Marshal. Whoever leads still gives double, and bonds are unchanged.",
    "A skill's two versions show at the Seat after you have used that skill 30 times. A save from before sees them all.",
  ] },
  { v: '0.99.6', name: 'Easier to Read', lines: [
    "WHAT'S NEW no longer opens by itself after an update: its button on the title says NEW instead. It shows the newest three versions, and SHOW OLDER for the rest.",
    "OPTIONS has an ACCESSIBILITY page: warning colours, impact flashes, screen shake and holds are there now.",
    "New: TEXT SIZE. Large makes tips, notes and the words under the mouse a quarter bigger.",
    "New: ASSIST. Take 75% or 50% damage, and give perfect dodges and counters a window 50% wider. Fights pay the same, and their grade shows ASSIST.",
  ] },
  { v: '0.99.5', name: 'One Place Each', lines: [
    "The gate screen has one HARDER button. It holds the Red Gate (on or off) and the six Omens, with one line that adds up the pay. A Red Gate takes no Omens.",
    "At the Desk, FIGHT AGAIN and THE ROLL are one row with two modes: ONE BOSS and ALL IN A ROW.",
    "Records live at the Desk and on the gate card. The Bestiary shows what a boss is and what it leaves, and replaying is done from the Desk.",
    "Lost hunters, old wounds, the old root, leaks, the wandering Undertaker and dens are FINDS: one short note the first time you meet one, and each one you meet is explained under HELP.",
    "Fixed: the gate screen crashed once Vorn's or the Ronin General's gate was open.",
  ] },
  { v: '0.99.4', name: 'A Few Moves at a Time', lines: [
    "Ashfang, the Bell Warden, Matron Silk and Vael no longer use every move from the start. Their first phase has at most 6 kinds of move, and each later phase adds at most 5.",
    "Each one keeps its four hardest moves until you have beaten it once. The next fight's name card says it HAS NEW MOVES.",
    "Your first kennel run meets only kennel wolves: no spiderlings or imps from later gates.",
    "Counters are simpler: one light attack, then a heavy attack, started while the boss shows blue. You no longer need to be in front of it, only not behind it.",
    "WOUND UP and ENRAGED are one row now, ENRAGED, with one number: how much harder the boss hits.",
    "The HEAVY ATTACK name over your pips shows only once a pip is lit.",
  ] },
  { v: '0.99.3', name: 'One Name Each', lines: [
    "Each thing has one name now. The System window's THRONE and MASTERY tabs are THE SEAT and THE DESK, like the places at home. The trees inside are still the Throne's.",
    "Shadows have a TIER (Common to Marshal). Fight grades (D to SSS) are always called fight grades. Named enemies are MARKED ENEMIES, never champions, and their tip gives the real numbers.",
    "Anchor, never splinter. Heavy attack, never finisher. XP, never experience. Grave Salt, never just salt. Boons at a fire, souls to raise.",
    "Distances are in metres (a hunter is about 2 m tall) instead of units.",
    "The longest skill, talent and gear texts are cut to 40 words or fewer, and the vague 'for a while' tips say what they mean.",
  ] },
  { v: '0.99.2', name: 'Fewer Stops', lines: [
    "Tips stop the game less. After one tip stops it, the next 25 seconds only show small notes at the left edge, and the game keeps going. Tips about something that can kill you still stop it.",
    "Some tips are always notes now: the map, level up, the grave light, fires, champions, buffs and debuffs, enrage, dash charges and the Undertaker.",
    "Your first run teaches fighting only. Grave lights, fires, champions, buffs and hazards wait until after your first boss fight.",
    "Long tips are shorter, and STEADY has its own tip after your first knockdown.",
    "CONTROLS is now HELP. It has the controls and a TIPS page with every tip you have seen, to read again.",
  ] },
  { v: '0.99.1', name: 'One Tree at a Time', lines: [
    "The first Ashfang kill no longer opens everything at once. It wakes the Throne with two trees, BLADE and PHANTOM, and gives you Arise, your first shadow and Riposte.",
    "The crown, Authority and signatures (holding the Command key) open once you have beaten a second boss, or a shadow reaches level 2. SOVEREIGN and SOCKETS open with them.",
    "Gravecall and OMENS now come with the Bell Warden, with VESSEL. TEMPERING opens at D rank, SKILLS (skill versions) once you know three skills from boss parts or reach C rank, and UMBRA at C rank.",
    "Talent points are never lost: points from levels wait for their tree, and a tree you have put points in always shows. A note at home says when a tree opens, and every tree now has its own first-time tip.",
    "A save from before this keeps Gravecall and the crown.",
  ] },
  { v: '0.99.0', name: 'Less at Once', lines: [
    "A new hunter is shown only what does something for him yet. The System window starts with STATUS, SKILLS and CONTROLS; the Throne and Mastery join after your first boss, the Forge once you could make something, and Shadows with your first shadow.",
    "At home the same goes for places: the Forge, the Seat, the Desk and your chest can't be used, and show no name, until they do something. The Low Gate stays dark until D rank and your first shadow.",
    "The Controls page explains shadow orders only once you can raise shadows. Mastery shows the shadow grades and the chance to rise only once shadows exist, and the Roll only once it is open.",
    "The Bestiary lists only what you have met or beaten, with no dark rows for the rest, and it joins the title menu once it has something in it.",
    "The gate tip no longer explains Red Gates before you can open one. A new tip does, the first time one opens. The post's GRAB drill appears once something has held you.",
    "Nothing is lost: a save that is further along sees everything it saw before.",
  ] },
  { v: '0.98.2', name: 'First Steps', lines: [
    "Fixed: opening the Forge on a new game, before any item could be made, crashed the game. It now says there is nothing to forge yet.",
    "Fixed: New Game could crash on its very first frame on fast screens.",
    "Fixed: the AUTHORITY tip (how the crown fills and pays for signatures) was never shown, because Vorn's crown tip had the same name and replaced it. Both now show.",
    "The Animation Showcase left the title menu: it had stopped working. The Bestiary's WATCH shows every beaten boss.",
  ] },
  { v: '0.98.0', name: 'Felt Hits', lines: [
    "Pressing dash with no charges left, or a skill that is still cooling down, now clicks and makes its slot flash red and shake. Before, nothing happened. The dash dial's empty slices flash red too.",
    "Getting hit now briefly freezes the game, longer for harder hits (up to a tenth of a second for a quarter of your health). The screen edges flash red, but the middle stays clear so you can see what comes next.",
    "The camera now jolts the way a hit drives its target, both when you hit and when you are hit, with less random shaking. SCREEN SHAKE in Options turns this down too.",
    "Each hit, swing, step and monster voice now plays a little higher or lower and a little quieter each time, so long chains and big crowds don't repeat the same sound.",
  ] },
  { v: '0.97.5', name: 'One Circle', lines: [
    ["The Ronin General's release has more of him in it: he dips the bare blade in the ink at his feet, drags its point round himself in one brush-stroke circle, then rips it up over his head, and the painted world runs out from his circle.", s => !!(s.bosses.ronin && s.bosses.ronin.clears)],
  ] },
  { v: '0.97.4', name: 'Underdrawing', lines: [
    ["When the Ronin General paints his dragon, its whole outline is sketched faintly on the floor first, so you can see where it goes. The brush lays wet grey ink that darkens to black behind it, flings drops of ink beside the body, and you hear it as it goes.", s => !!(s.bosses.ronin && s.bosses.ronin.clears)],
  ] },
  { v: '0.97.3', name: 'Wet Painting', lines: [
    ["The Ink Temple's four ink wells are carved stone basins of still black ink.", s => (s.rank || 0) > 2],
    ["In the General's mechanics: the anchors are iron stakes that rise out of the wells with the cord wound round them and fray as you cut; the seal stone is carved, with a knob and cord, and its shadow is soft; the painted dragon is brushed in wet ink with spines, legs, a head and whiskers, and its knots are tied cord.", s => !!(s.bosses.ronin && s.bosses.ronin.clears)],
  ] },
  { v: '0.97.2', name: 'Paper and Water', lines: [
    ["The Ink Temple's floors have their own music: a quiet piece for exploring, and a faster one with shamisen and taiko when enemies close in.", s => (s.rank || 0) > 2],
  ] },
  { v: '0.97.1', name: 'Torn Binding', lines: [
    ["When the Ronin General's sword binding breaks, the ropes split, unwind and hang torn from the sheath, and the paper seals tear in two. His tiger spirit has rounder hips and ears that show from behind.", s => !!(s.bosses.ronin && s.bosses.ronin.clears)],
    ["His shadow has a Grave Kin gift: every 4th shadow hit on the same threaded enemy bursts as ink for 40% of your attack.", s => !!(s.bosses.ronin && s.bosses.ronin.clears)],
  ] },
  { v: '0.97.0', name: 'The Ink Temple', lines: [
    ['A new B-rank gate, the Ink Temple, opens once you hold B rank. Its boss is the first B-rank gate boss: two forms, two mechanics and a last act of his own.', s => (s.rank || 0) > 2],
    ["He has his own music for each form and his own sounds, made from the music's drums, bells and flutes.", s => (s.rank || 0) > 2],
    ["The temple has three floors of its own: the outer stairs, the scriptorium and the sword garden, with four new monsters. In the scriptorium, ink-soaked scrolls drip: a red circle fills for 1 s, then the drop hits for 16 and leaves wet ink that slows you by 40% for 3 s.", s => (s.rank || 0) > 2],
    ['Beating him gives an Ink Stone; breaking his parts gives their own materials. From them: The Wet Brush (Gloamblade sword), The Ink Scythe (Mourncaller scythe), The Ink Coat and The Red Seal charm.', s => !!(s.bosses.ronin && s.bosses.ronin.clears)],
    ['Two skills from his parts: Seal (stamp an enemy; your next 3 hits on it burst for 1.6 times your attack) and Thorn Stroke (a rush whose path stands up as thorns).', s => !!(s.bosses.ronin && s.bosses.ronin.clears)],
    ['Seal and Thorn Stroke each have two versions: Wide Seal and Held Seal, Crossed Thorns and Step Back. The Wet Brush and The Ink Scythe have their own blades, and their light and heavy attacks write in ink: each swing leaves a brushstroke that dries grey and fades in about 1 s, hits splash ink, and heavy attacks leave a blot on the floor.', s => !!(s.bosses.ronin && s.bosses.ronin.clears)],
    ['He can be raised with Arise. His shadow brings a pair skill, Ink and Seal, and adds max mana.', s => !!(s.bosses.ronin && s.bosses.ronin.clears)],
    ['Fix: Arise grudges for Vorn and Hale and Hollow are now kept between sessions.', s => !!(s.bosses.demon && s.bosses.demon.clears) || !!(s.bosses.twins && s.bosses.twins.clears)],
  ] },
  { v: '0.96.0', name: 'Red Songs', lines: [
    ['Red Gate bosses have their own music: a darker, faster, lower take on the boss theme, with a heartbeat drum and a choir under it. Each Red boss has two versions, one for each form.', s => Object.keys(GATES).some(g => redOpen(s, g))],
    ["The Archmage's last mechanic has its own music: a ticking clock under a choir that climbs while you hold the book open.", s => !!(s.bosses.mage && s.bosses.mage.clears)],
  ] },
  { v: '0.95.2', name: 'Own Voices', lines: [
    ["Every skill version and the talents that make a sound have their own sounds now, instead of borrowing the bosses'. Each ends a little differently for your path: black fire for the Gloamblade, a pale bell for the Mourncaller.", s => !!s.job],
    ["Skills and gear a boss taught you sound like yours, not like the boss.", s => s.clears > 0],
    ["Every gate monster has its own voice when it threatens, attacks, gets hurt and dies, and its own attack sounds. None of them borrow a boss's sounds any more.", s => s.clears > 0],
    ['Bosses that shared sounds with each other or with smaller monsters have their own versions.', s => s.clears > 0],
    ['Sounds use the drums, gongs and bells the music plays on, so they stand out in a busy fight.', s => s.clears > 0],
    ["Fixed: Ashfang's howl had been playing Dread Howl's sound. Fixed: one memory and three pair skills had a cut sound that never played.", s => s.clears > 0],
  ] },
  { v: '0.95.1', name: 'Strong Start', lines: [
    ['Each level up to level 20 gives 2 talent points instead of 1. Levels after 20 still give 1. If you are past level 1, the extra points are yours now: level 20 has 38 from levels instead of 19.', s => s.clears > 0],
    ['Past level 20, every level takes the same XP as level 20 did: 12,128.', s => s.level >= 15],
  ] },
  { v: '0.95.0', name: 'Wings and Leaps', lines: [
    ['Skybreaker has its own leap for each path. Gloamblade: the shadow hand pushes off the floor, and you land beside the blade driven straight down. Mourncaller: the scythe goes up overhead in the air, and its hook comes down into the floor.', s => ownsSkill(s, 'sky') && !!s.job],
    ["Bloodwing has its own swing for each path. Gloamblade: both arms spread like wings, the shadow hand one of them. Mourncaller: the scythe drawn far back and swept through in both hands.", s => ownsSkill(s, 'bloodwing') && !!s.job],
    ["Ruler's Grasp: the Mourncaller reaches out with the scythe's hook instead of an empty hand, then whips the thing forward. Reel pulls it back the same way.", s => ownsSkill(s, 'grasp') && s.job === 'mourn'],
  ] },
  { v: '0.94.9', name: 'Pyre', lines: [
    ["Gravecall: Last Stand's shadows smoulder with black fire (Gloamblade) or pale motes (Mourncaller), and each taunt sends out a ring in your path's colour.", s => !!s.ariseUnlocked && !!s.job],
    ["Gravecall: Pyre's shadows burn up as their time runs out, faster at the end. They go off in black fire (Gloamblade) or pale ghost fire (Mourncaller).", s => !!s.ariseUnlocked && !!s.job],
  ] },
  { v: '0.94.8', name: 'Hold the Line', lines: [
    ['Gallows Hook: while Hang holds an enemy, you hold the line up: the shadow hand (Gloamblade) or the scythe hook (Mourncaller) raised high. You can still walk. Black fire burns on the line, or a pale bead runs along it.', s => ownsSkill(s, 'gallows') && !!s.job],
    ["Gallows Hook: in Swing you lean out from the hook with the line in your free hand and your weapon held out on the far side. Its cuts are in your path's colours.", s => ownsSkill(s, 'gallows') && !!s.job],
  ] },
  { v: '0.94.7', name: 'Burst', lines: [
    ['Outcry: Burst has its own pose for each path. Gloamblade: coiled low, then the shadow hand thrown open, with black fire down the cone. Mourncaller: the scythe drawn right round behind you, then one wide reap with a pale slash across the front.', s => ownsSkill(s, 'outcry') && !!s.job],
    ['Outcry: Walking Beam leaves a mark at each step you take while it fires: black fire (Gloamblade) or a small pale ring (Mourncaller).', s => ownsSkill(s, 'outcry') && !!s.job],
  ] },
  { v: '0.94.6', name: 'Tripwire', lines: [
    ['Web Trap: Tripwire is drawn low along the floor. Gloamblade: with the shadow hand, black fire running out along the wire. Mourncaller: with the scythe tip, pale sparks along it and a bead running along the wire.', s => ownsSkill(s, 'trap') && !!s.job],
    ['Web Trap: Cocoon is thrown, then yanked tight. Whatever it catches is wound round in black fire (Gloamblade) or pale threads (Mourncaller).', s => ownsSkill(s, 'trap') && !!s.job],
  ] },
  { v: '0.94.5', name: 'Echo', lines: [
    ['Toll: Second Toll shows the echo where it strikes. Fire (Gloamblade) or pale bits (Mourncaller) gather on the spot, then a shadow chop comes down and rings it.', s => ownsSkill(s, 'toll') && !!s.job],
    ['Toll: Stilled Bell has its own pose, since it strikes nothing: you lower your weapon, raise your free hand flat, and press it down. Black smoke (Gloamblade) or still pale motes (Mourncaller) mark the edge and everything it slowed.', s => ownsSkill(s, 'toll') && !!s.job],
  ] },
  { v: '0.94.4', name: 'Moonlines', lines: [
    ['Moonline has its own look for each path, with a burst where you sink in and another where you come out. Gloamblade: the shadow hand goes flat on the floor as you sink, and you come out cutting. Mourncaller: you sink wrapped round the scythe and come out with a wide reap.', s => ownsSkill(s, 'moonline') && !!s.job],
    ['Moonline: Return warps you back in the same burst, and you land in the cut. Eclipse Line has its own pose, since you stay where you are: the Gloamblade pushes the cut out with the shadow hand, and the Mourncaller swings the scythe flat and points the cut down the line.', s => ownsSkill(s, 'moonline') && !!s.job],
  ] },
  { v: '0.94.3', name: 'Threads', lines: [
    ["Four Swords: the Mourncaller's threads are clean lines from your hand to each sword's grip, with a bright bead running along each one. The Gloamblade's black fire now burns along the blades instead of piling up on the floor.", s => ownsSkill(s, 'foursword') && !!s.job],
    ['Double Back: you push off low as you turn. Gloamblade: the shadow hand on the floor. Mourncaller: the scythe swung round low behind you.', s => !!s.linkSkill && !!s.job],
  ] },
  { v: '0.94.2', name: 'Four Hands', lines: [
    ['Four Swords has its own spin for each path, and you turn a second time with the second cut. Gloamblade: the shadow hand raised over your head and black fire on the swords. Mourncaller: the scythe held out at full reach, with pale threads from your free hand to each sword.', s => ownsSkill(s, 'foursword') && !!s.job],
    ['Four Swords: Volley no longer shows a spin slash, since it does not spin. Each sword is thrown from a hand in turn, with a short slash in your path colours. Orbit keeps the black fire or the threads for as long as it lasts.', s => ownsSkill(s, 'foursword') && !!s.job],
  ] },
  { v: '0.94.1', name: 'Bite and Tear', lines: [
    ['Pounce has its own look for each path. Gloamblade: three whole-body blows (the shadow hand bites, the sword stabs, then he rips back), with shadow claws on each one. Mourncaller: the scythe hook rakes it three times. The rakes use the path colours.', s => !!s.linkSkill && !!s.job],
    ['Double Back has its own look for each path. Gloamblade: black fire bursts where you turn and trails behind you. Mourncaller: a pale ring and a ghost sweep where you turn, and pale threads behind you.', s => !!s.linkSkill && !!s.job],
  ] },
  { v: '0.94.0', name: 'Three Cuts', lines: [
    ["Headsman has its own look for each path. Gloamblade: the shadow hand burns with black fire as the blade goes up, then slams the floor beside it. Mourncaller: the scythe goes up overhead, and its hook comes down into the floor.", s => !!s.haleSkill && !!s.job],
    ['Quartering is now three real swings instead of one pose. Gloamblade: sword, shadow claw, then both together. Mourncaller: a reap, the return reap, then the scythe overhead.', s => !!s.haleSkill && !!s.job],
    ['Stay the Blade keeps the blade raised while you hold the key, and it gathers black fire or pale threads. Its slash no longer comes out early, and the floor no longer splits twice.', s => !!s.haleSkill && !!s.job],
  ] },
  { v: '0.93.2', name: 'Lone Monarch', lines: [
    ["Lone Monarch (Vessel) also gives one boss shadow's Aspect while no shadows are deployed. Pick which one on the talent's card in the Throne.", s => throneOpen(s)],
    ['The hunter card shows your Aspects: stat points in violet beside each stat, and the rest on an ASPECTS line.', s => (s.shadows || []).length > 0],
    ['Blood Price: skills cost 0.4 health for each point of mana (was 0.5), and skill hits heal 20% of their damage (was 10%). The mana a skill would have cost now counts toward Umbral Blade.', s => throneOpen(s)],
  ] },
  { v: '0.93.1', name: 'Sovereign', lines: [
    ['A tip the first time you open Umbra, Vessel or Sovereign in the Throne, and the first time a skill is on your fifth key.', s => throneOpen(s)],
  ] },
  { v: '0.93.0', name: 'Sovereign', lines: [
    ['The SOVEREIGN tree (the army) opens in the Throne, with 12 talents.', s => throneOpen(s)],
    ['Deep Roster (+1 Command), Kinship (your lead shadow gives 3x its Aspect instead of 2x), Standing Order (shadows you send keep to their mark until it dies, +15% damage to it).', s => throneOpen(s)],
    ['Shared Fury (a heavy attack of four pips or more sends every shadow at what it hit), Rearise (fallen shadows re-form in 10 s, free by hand), Quick Call (the Pair bar fills 30% faster).', s => throneOpen(s)],
    ['Close Ranks (+20% shadow damage near you), Shadow Exchange (tap Command while it cools down to swap places with your lead), Second Aspect, Encore (free signatures for 6 s after a pair skill), First Command, Legion (+2 Command).', s => throneOpen(s)],
    ["The Throne's tabs are sized to their names, so every name fits.", s => throneOpen(s)],
  ] },
  { v: '0.92.0', name: 'Umbra and Vessel', lines: [
    ['Two more trees open in the Throne: UMBRA (skills and mana) and VESSEL (survival, risk and items), with 12 talents each.', s => throneOpen(s)],
    ['Umbra: Deep Well, Overflow and Long Shadow; Echo Cast, Sigil and Cold Cast; Spell Chain, Umbral Blade, Chain Burn and Twin Versions; Fifth Seal (a fifth skill slot, on V); Blood Price (skills cost health).', s => throneOpen(s)],
    ['Vessel: Hardy, Devour and Scar Tissue; Stoneblood, Blood Back and Grit; Field Alchemy, Break Charges, Iron Will and Last Gasp; Berserk; Lone Monarch.', s => throneOpen(s)],
    ['Twin Versions gives seven skills a third choice, BOTH, which uses both of their versions at once. Pick it under the skill on the Skills tab of the Throne.', s => throneOpen(s)],
    ['A new key, Skill 5 (V), for the Fifth Seal. It can be changed under CONTROLS.', s => throneOpen(s)],
  ] },
  { v: '0.91.0', name: 'Black Star', lines: [
    ['Gloamblade and Mourncaller each get a new heavy attack for L-H at level 12, for L-L-H at level 16 and for L-L-L-H at level 19. Pick the old or the new one for each string on the Path tab of the Throne. Changing is free.', s => !!s.job && s.level >= 12],
    ['Gloamblade: NIGHT LANCE (L-H) thrusts the shadow blade 270 units in a straight line, and counters. DUSK CLEAVE (L-L-H) leaves a line of shadow blade on the floor that bursts 0.35 s later.', s => s.job === 'gloam' && s.level >= 12],
    ['Gloamblade: BLACK STAR (L-L-L-H). Hold your shadow hand up for 1.3 s. A black star forms at your fingertips and pulls small enemies within 300 units in toward you, then closes into your fist. Then you hop forward and slam it into the floor, where it bursts in black fire for 7.5x. You can be hit while your hand is up.', s => s.job === 'gloam' && s.level >= 19],
    ['Mourncaller: GRAVE SNARE (L-H) holds small enemies in front of you for 1.4 s, and counters. PROCESSION (L-L-H) sends a line of pale breath 340 units on from the sweep.', s => s.job === 'mourn' && s.level >= 12],
    ['Mourncaller: LAST RITES (L-L-L-H). Three rings of pale breath, out to 120, 180 and 240 units. The last one uses up grave threads for more damage.', s => s.job === 'mourn' && s.level >= 19],
  ] },
  { v: '0.90.0', name: 'The Last Four', lines: [
    ['A new skill at level 13, SKYBREAKER: leap up to 420 units toward the cursor and slam down, hitting everything within 150 units of where you land. On a boss it wears down the part under the cursor twice as fast as a heavy attack.', s => s.level >= 13],
    ['A new skill at level 15, THOUSAND CUTS: 12 quick cuts in 1.4 s at everything in front of you, then a harder last cut. Afterwards you have 4 pips.', s => s.level >= 15],
    ["A new skill at level 17, RULER'S GRASP: seize a small enemy near the cursor, or a stone from the floor, and throw it for 3.5x. If it hits a boss flashing blue, it counts as a counter.", s => s.level >= 17],
    ['A new skill at level 20, QUICKSILVER: for 8 s you move and attack 30% faster, and your dash charges come back twice as fast.', s => s.level >= 20],
    ["Each has two versions in the Throne: Fissure and Grounder (Skybreaker), Advancing Storm and Final Verse (Thousand Cuts), Debris Shield and Reel (Ruler's Grasp), Overdrive and Clean Run (Quicksilver).", s => s.level >= 13 && throneOpen(s)],
  ] },
  { v: '0.89.0', name: 'Veil and Howl', lines: [
    ['A new skill at level 9, MIRROR VEIL: stand ready for 1.2 s. The first hit on you in that time does no damage, and you answer it with a cut. Grabs go through it. Answering a boss\'s hit counts as a counter.', s => s.level >= 9],
    ['A new skill at level 11, DREAD HOWL: small enemies within 260 units are stunned for 2 s, and bosses and large enemies are marked for 8 s. Your shadows deal 15% more damage to anything marked.', s => s.level >= 11],
    ['Both have two versions in the Throne. The Skills tree there now has the level skills on its left page and the boss skills on its right.', s => throneOpen(s)],
    ['The SKILLS list scrolls with the mouse wheel when there are more than fit.', s => s.level >= 9],
  ] },
  { v: '0.88.0', name: 'Five Skills', lines: [
    ["Breaking Vael's gauntlet teaches OATHLESS DRAW: a draw-cut straight down a line. If a hit lands on you just after you press it, you take no damage and the cut deals more.", s => bossBeaten(s, 'vael')],
    ["Breaking one of Rourke's guns teaches DEAD AIM: your shadow hand becomes a pistol for three quick shots.", s => bossBeaten(s, 'rourke')],
    ["Breaking Eschar's crystal teaches BLOOD WING: a wide sweep in front that gives back a little health and carries you back a step.", s => bossBeaten(s, 'eschar')],
    ["Breaking Chiyo's sword guard teaches SHEATHE: your next attack draws in one cut, harder the longer you waited.", s => bossBeaten(s, 'chiyo')],
    ["Breaking the Living Sheath's tail teaches MILLSTONE: a ring of coils turns round you, cutting enemies and destroying enemy shots.", s => bossBeaten(s, 'serpent')],
    ['Each of them has two versions in the Throne, and the Skills tree there now has two pages.', s => throneOpen(s)],
    ['Each path does them its own way: the Gloamblade with black fire, the Mourncaller with pale breath, ghost trails and bone.', s => !!jobOf(s)],
    ['At C rank you must pick a path: the NOT YET button on the path screen is gone.', s => jobOpen(s)],
  ] },
  { v: '0.87.0', name: 'Answered', lines: [
    ['Ordering a signature is an event: you give a short command (each path its own), the shadow lights up with its name and move above it, the room dims for a moment, the first blow lands with weight, and its whole damage shows in large violet numbers.', s => s.shadows.length > 0],
    ["A boss shadow's signature also slides its face in at the left edge.", s => s.shadows.some(q => SHADOW_DEFS[q.type] && SHADOW_DEFS[q.type].boss)],
  ] },
  { v: '0.86.0', name: 'Red Blossoms', lines: [
    ['The Unswept Garden has a Red Gate. Red Chiyo has more health, hits harder and fights in new ways. You get 3 tries.', s => redOpen(s, 'garden')],
    ['The Drowned Grove has a Red Gate. The Red Living Sheath has more health, hits harder and fights in new ways. You get 3 tries.', s => redOpen(s, 'grove')],
  ] },
  { v: '0.85.0', name: 'Aspects', lines: [
    ['Every shadow in your squad gives you an Aspect: stat points or a bonus, shown on its card in SHADOWS. Whoever leads gives double. You keep it if the shadow falls. Not in exams.', s => s.shadows.length > 0],
    ['Boss shadows give a large Aspect that grows with their grade. Small shadows give one small fixed bonus for each type, however many bodies it stands as.', s => s.shadows.some(q => SHADOW_DEFS[q.type] && SHADOW_DEFS[q.type].boss)],
    ['Stat points from Aspects show in violet beside your own in STATUS.', s => s.shadows.length > 0],
    ['Each pair skill has its own sounds.', s => typeof pairUnlocked === 'function' && pairUnlocked(s)],
  ] },
  { v: '0.84.0', name: 'The Reading Hall', lines: [
    ['A new promotion: the B-RANK PROMOTION opens once you have beaten the boss of the Moon Hall.', s => !!(s.bosses.demon && s.bosses.demon.clears)],
    ['Rank-up fights let you bring one boss shadow, no more.', s => (s.rank || 0) >= 1],
    ['The B-rank boss has mechanics: while one runs he cannot be hurt, and you have a job to do. Fail it and you take a huge hit.', s => !!(s.bosses.mage && s.bosses.mage.clears)],
    ['His book and his crown can be broken. Breaking the book gives a back cosmetic.', s => !!(s.bosses.mage && s.bosses.mage.clears)],
    ['Three new pieces from him at the Forge: Rimewrit, Reader\'s Mantle and The Seal-Stone. Five challenges.', s => !!(s.bosses.mage && s.bosses.mage.clears)],
    ['Red Gates of the C-rank gates open once you reach B rank.', s => (s.rank || 0) >= 3],
  ] },
  { v: '0.83.0', name: 'Together', lines: [
    ['PAIR SKILLS: each boss shadow you lead has a move it does together with you. The Pair bar under the crown fills through a fight, and faster each time you spend the crown on a signature. Full, press the Pair key.', s => typeof pairUnlocked === 'function' && pairUnlocked(s)],
    ['While a pair skill plays, nothing can hurt you or your shadow except a boss mechanic.', s => typeof pairUnlocked === 'function' && pairUnlocked(s)],
    ["During a boss's mechanic, its health and Stagger bars go grey: it can't be hurt or staggered until it is over.", s => (s.rank || 0) >= 3],
    ['Headsman: new animation. The blade is held in sight above you and follows the cut down into the floor.', s => !!s.haleSkill],
    ['Outcry: new animation. The beam gathers on and leaves from your sword (or your shadow hand, or your scythe).', s => !!s.tholeSkill],
    ['Gallows Hook: new throw, a thicker rope from your hand and a real hook.', s => !!s.hollowSkill],
    ['Four Swords: four real swords sweep round you twice.', s => !!s.vornFour],
    ['Gloamblade Toll: low flames run out ahead of you.', s => !!s.bellSkill],
  ] },
  { v: '0.82.0', name: 'Second Thoughts', lines: [
    "The SKILLS tab has a talent for every skill you've learned from a boss, and for Gravecall. Each opens two other versions of the skill, changed in how it works, not only in its numbers.",
    ['Gravecall: Last Stand (four tougher shadows that last longer and draw enemies) or Pyre (they burst into black fire after a moment).', s => !!s.ariseUnlocked],
    ['Alpha Lunge: Double Back (press again to lunge straight back) or Pounce (stops on a big enemy and mauls it).', s => !!s.linkSkill],
    ['Toll: Second Toll (a weaker ring follows) or Stilled Bell (no ring; everything near you slows).', s => !!s.bellSkill],
    ['Web Trap: Tripwire (a line of web from you to the cursor) or Cocoon (holds one enemy longer; your next heavy attack on it hits harder).', s => !!s.silkSkill],
    ['Outcry: Walking Beam (narrower, but you can walk) or Burst (no sweep; one big cone that knocks down).', s => !!s.tholeSkill],
    ['Headsman: Stay the Blade (hold it raised; it can counter) or Quartering (three cleaves in a fan).', s => !!s.haleSkill],
    ['Gallows Hook: Hang (holds an enemy up on the line) or Swing (hook the floor and swing round it, cutting).', s => !!s.hollowSkill],
    ['Moonline: Return (come back along the line, cutting again) or Eclipse Line (the cut goes without you).', s => !!s.vornLine],
    ['Four Swords: Orbit (the swords circle you for a while) or Volley (they fly at the cursor).', s => !!s.vornFour],
    "Fixed versions: Twin Step's second charge leaves a shade again, Vital Chain can reset at most twice in 6 s, and Whirl adds a little Stagger to what it can't drag.",
  ] },
  { v: '0.81.0', name: 'Honed', lines: [
    "Reworked Blade talents. Whetted is now Honed: every third light attack in a row on the same enemy deals 30% more. Launcher doubles the Stagger of your launching attack on a boss. Reaper's Reach also fires when a heavy attack breaks a boss's part or knocks a boss down.",
    'Unbroken Chain: your pips never fade during a fight, and at full pips your light attacks go on as the last of the chain until you spend them.',
    'Reworked Phantom talents. Keen is now Flank: hits from the side get the crit chance of hits from behind. Second Wind is now Late Step: a dash hit just too late for a perfect dodge still gives the charge back and a short opening. Deadly Tempo now also grows when you counter.',
    'Your points stay where they were: the talents kept their places.',
  ] },
  { v: '0.80.0', name: 'Tempered', lines: [
    'The Throne changed shape, so every talent point has been given back once. Spend them again as you like.',
    'New SKILLS tab: one talent for each skill that has other versions. The sockets are gone from the other trees.',
    'New TEMPERING tree for any build: Sunder, Sure Footing and Surer Footing moved here, with Deep Pockets (one more potion), Salt Nose (+15% Grave Salt), Trophy Hunter (+5% damage to a boss for each part broken), Steady Hands (potions heal 30% more) and Tempered (+2 to every stat).',
    'New Blade talents: Charged Edge (hold the heavy attack to charge it), Cross Cut (light attack just as a heavy attack lands to cut again) and Whetstone Turn (a heavy attack soon after a dash starts with two pips).',
    'New Phantom talents: Answer (a counter gives a pip and a quicker next attack), Read (each counter gives you longer to counter) and Backstep (dashing away from a close enemy cuts it).',
    "Renamed: the Rally talent is Blood Back, Cyclone Cut's Maelstrom is Whirl, and the memories Quicksilver, Afterimage and Thousand Cuts are Courier's Legs, Trailing Shade and Tailor's Cuts.",
  ] },
  { v: '0.79.1', name: 'Kindled', lines: [
    ['At full motes the Gloamblade is Kindled: his sword burns as a blade of black fire, fire bursts round him as it lights, and his light attacks leave black flame along their cuts.', s => jobOf(s) === 'gloam'],
    ['New Gloamblade talents: Ember Step (your dash leaves black fire) and Shadow Twin (while Kindled, the shadow arm cuts again every third light attack).', s => jobOf(s) === 'gloam'],
    ["New Mourncaller talents: Puppet String (small threaded enemies that die rise as your shadows for a while) and Last Words (a dead enemy's thread jumps to the next).", s => jobOf(s) === 'mourn'],
  ] },
  { v: '0.79.0', name: 'Two Paths, Two Trees', lines: [
    ["The Throne has a PATH tab: eight talents for the path you walk, in four rows. Changing path moves your points to the same places on the other path's tree.", s => jobOpen(s)],
    ["Gloamblade's tree: slower motes, a longer Grasp, black fire on the floor, the arm answering your counters, harder hits while Kindled, a sixth mote, pulling Gloam Rising and Eclipse, and Black Sun.", s => jobOf(s) === 'gloam'],
    ["Mourncaller's tree: longer threads, a wraith on your light attacks, a harder Return, mana from your shadows, the wraith with Reaping Order, Knot, Mourning and Cortege.", s => jobOf(s) === 'mourn'],
    ['Grave Kin you have found are listed on your hunter card and under each shadow.', s => !!s.kin && Object.keys(s.kin).length > 0],
    "Fixed: the Gloamblade's shadow-arm grabs could freeze a boss for good.",
  ] },
  { v: '0.78.0', name: 'Threads and Motes', lines: [
    'Dashing no longer clears your pips. A second dash within 1.5 s still does.',
    ["Gloamblade: a heavy attack spends all your motes, and each one adds 4% to its damage. At five motes your light attacks reach 15% further. Motes fade one at a time after 6 s without a hit.", s => jobOpen(s)],
    ["Mourncaller: shadows go for threaded enemies first and deal 20% more to them, and each of their hits on one makes your next attack wind up faster.", s => jobOpen(s)],
    ["Mourncaller: your moves that call a shadow now always strike with it. With no shadow standing, a pale wraith comes in its place. Reaping Order deals more for each thread it spends.", s => jobOpen(s)],
    ["Mourncaller: the more shadows you have standing, the harder you hit, and some shadows give the Mourncaller something extra of their own. Find out which.", s => jobOpen(s)],
    "Fixed: the Gloamblade's Shade Step could freeze a boss fight.",
  ] },
  { v: '0.77.2', name: 'Every Blow', lines: [
    ["Every one of Vorn's attacks now lands with something to see, in the light of the sword he holds: cuts flash along their length, circles burst and crack the floor, sweeps leave an arc, rings flare. The harder the blow, the bigger it lands.", s => !!s.bosses.demon],
    ["The Flamberge's wall is real fire now, flaring each time it burns, and when Vorn moves fast he leaves red afterimages behind him.", s => !!s.bosses.demon],
    ["Watching Vorn in the Bestiary shows each of his moves by its name.", s => !!s.bosses.demon],
  ] },
  { v: '0.77.1', name: 'Plainly Seen', lines: [
    ["Vorn's Time Stop now looks like one: the world goes grey, he leaves a still copy of himself at each place he cuts from, the cuts hang white, and colour comes back in a flash as they all land.", s => !!s.bosses.demon],
    ["His Crown of Swords comes down in columns of gold; gold threads run from each sword to him, he sits in a gold shell with a crown over his head, and each sword you break snaps its thread.", s => !!s.bosses.demon],
    ["His Sword Spine drives the greatsword deep into the floor: a crater, red cracks, thrown rock and dust. Swords stuck in the floor now stand in it instead of showing the part underground.", s => !!s.bosses.demon],
  ] },
  { v: '0.77.0', name: 'Red Moon', lines: [
    ["The Moon Hall has a Red Gate. Red Vorn has more health, hits harder and fights in new ways. You get 3 tries.", s => redOpen(s, 'moon')],
    ["Its feat, OWED NOTHING, gives the title THE DEBTLESS.", s => redOpen(s, 'moon')],
  ] },
  { v: '0.76.1', name: 'By Ear', lines: [
    ["Each of Vorn's swords now makes its own short sound as it comes out of its tear, so you can learn them by ear as well as by their light.", s => !!s.bosses.demon],
    ["Vorn's charges always run on past you instead of stopping on top of you, and the second safe slice of his stomp lands where you can see it and reach it.", s => !!s.bosses.demon],
  ] },
  { v: '0.76.0', name: 'Every Light', lines: [
    ["Vorn has five new attacks with his own swords: blades left along his dashes that all cut up at once, four charges (the last can be countered), eight of him in a ring, a black hole that pulls you in, and a stomp that leaves one safe slice of the floor.", s => !!s.bosses.demon],
    ["Each of Vorn's swords now has its own colour of light, in the tear it comes out of and along its blade, so you can learn which is which.", s => !!s.bosses.demon],
  ] },
  { v: '0.75.1', name: 'Low Voices', lines: [
    ["The music for Vorn's last form now has a men's choir woven through the piano: humming under the quiet parts, singing out in the loudest.", s => !!s.bosses.demon],
  ] },
  { v: '0.75.0', name: 'Shown in Full', lines: [
    ["Vorn's two changes are long scenes now (about 14 and 18 seconds): you see each step, from the cracks and the new arms to the sky full of swords. You can still move, and he can't be hurt. Later tries play them twice as fast.", s => !!s.bosses.demon],
  ] },
  { v: '0.74.0', name: 'Three Pieces', lines: [
    ["Each of Vorn's forms has its own piece of music now, not the same tune made louder: a waltz, then a driving piece with drums and choir, and the last form on piano alone.", s => !!s.bosses.demon],
  ] },
  { v: '0.73.0', name: 'The Domain', lines: [
    ["In his last form Vorn never touches the lake: he hovers just off it. He has eight more swords, each with its own rule: an eye that makes the blade run your own path, a coffin you break out of, a thread that pulls you back, a ring of swords that shields him until you break them, a hole that pulls you in, a darkness where his warnings only show in the moonlight, a blade with no warning but its shadow, and a turning spiral of blades.", s => !!s.bosses.demon],
  ] },
  { v: '0.72.0', name: 'Eleven More', lines: [
    ["Once his wings are out, Vorn has eleven more swords, and each asks something different of you: rings to dash through, a sentence that punishes any hit, a swarm that follows you, a blade that sweeps the whole floor, hooks, thorn walls, a mirror that doubles his attacks, a jaw left on the floor, knives that bounce, and a loop to escape.", s => !!s.bosses.demon],
  ] },
  { v: '0.71.0', name: 'Torn Air', lines: [
    ["The tears Vorn pulls his swords out of are far bigger and louder: the air cracks first, then rips open into a black void with burning lips, and slams shut after.", s => gateOpen(s, 'moon')],
    ["One of Vorn's swords comes out sheathed: while he waits with his hand on the hilt, attacking or dashing inside the pale ring draws him at once. Wait, and step off the line when he draws.", s => gateOpen(s, 'moon')],
    ["Vorn can fly. With his wings out he takes off, hangs over you with his shadow on the floor under him, and dives. Your melee can't reach him in the air; ranged skills can. After a dive he stays down a moment.", s => !!s.bosses.demon],
  ] },
  { v: '0.70.0', name: 'Arsenal', lines: [
    ["Vorn pulls other swords out of tears in the air, each with its own move. The hilt comes out first, so once you know a sword, its hilt tells you what is coming. Spent swords come apart into feathers and ash.", s => gateOpen(s, 'moon')],
  ] },
  { v: '0.69.0', name: 'Black Feathers', lines: [
    ["Vorn's wings are black feathers now, not skin: long splayed flight feathers, a few worn or missing, a cold sheen where the light catches them.", s => !!s.bosses.demon],
    ["Vorn has an aura: black flame with red edges, and every so often a red slash cuts through it. Once his wings are out, feathers fall off him and ash rises off his cracks.", s => gateOpen(s, 'moon')],
  ] },
  { v: '0.68.0', name: 'No Moon', lines: [
    ["A lost party went into the Moon Hall before you: THE VANCE PARTY. Find all four to earn the memory NO MOON (after a kill, your next heavy attack within 3 s is a critical hit) and the title NIGHTWALKER.", s => gateOpen(s, 'moon')],
    ["The Moon Hall's floors can hold an old wound, A CHIPPED HORN: break it, and Vorn's horns start the fight cracked.", s => gateOpen(s, 'moon')],
    "The registry now has a lantern for every lost party; the eighth and ninth were missing.",
  ] },
  { v: '0.67.0', name: 'Called Up', lines: [
    ["Vorn can now be raised. He went down into his own shadow, so the hunter calls him back up out of the floor. Close, and he tries to pull himself back under.", s => !!s.bosses.demon],
    ["VORN's shadow fights in his four-sword form: a quick cut in front, BEHIND YOU from level 10 (down into the floor and up at its mark's back), and FOUR CUTS as his signature, an X and then a cross through everything round him. Trait BLOOD ON THE BLADE: each hit he lands adds 6% to his damage, up to 30%, until he goes 4 s without landing one. Bond BEHIND YOU: a perfect dodge sends him up behind whoever attacked you, with a cut.", s => s.shadows.some(x => x.type === 'vorn')],
    ["A new shadow socket on the Throne, CROSSED BLADES, opened by Vorn's shadow: when you counter a boss, it takes 12% more damage from you for 4 s, more at a higher grade. A boss it is on shows CROSSED.", s => !!s.bosses.demon],
  ] },
  { v: '0.66.0', name: 'Moonless', lines: [
    ["Two new link skills. Break Vorn's sword tip to learn MOONLINE: you go through your shadow toward the cursor and come out on the far side, cutting everything on the way, and nothing can hurt you while you cross. Break one of his back arms to learn FOUR SWORDS: four shadow swords cut all the way round you, twice.", s => !!s.bosses.demon],
    ["Three new pieces at the Forge, made from his parts and the Moon Shard he drops.", s => !!s.bosses.demon],
    ["MOONLESS (weapon): heavy attacks deal 25% more damage to an enemy's back. Its fourth heavy attack is ONE LINE: you go through your shadow and come out far ahead, cutting everything on the line, untouchable while you cross.", s => !!s.items.moonless || matKnown(s, 'moonshard')],
    ["MOONLIT COAT (armour): after a perfect dodge, your skills cost no mana for 3 seconds. At most every 8 seconds.", s => !!s.items.vcoat || matKnown(s, 'moonshard')],
    ["BLOOD MOON SHARD (charm): while you are below half health, your hits deal 15% more damage.", s => !!s.items.bloodmoon || matKnown(s, 'vHorn')],
  ] },
  { v: '0.65.0', name: 'Moon Hall', lines: [
    ["A new C-rank gate, THE MOON HALL, opens once Hale and Hollow are beaten. Its boss is VORN, THE DEMON SWORDSMAN, with his own music and sounds.", s => gateOpen(s, 'moon')],
    ["Vorn moves through shadows: he sinks into a pillar's shadow or yours and comes out somewhere else. While he is under, he can't be hit.", s => gateOpen(s, 'moon')],
    ["Some of his attacks lock blades with you. Press any attack fast to win the clash: he is thrown back and takes 30% more damage for a few seconds. Lose it and he cuts you.", s => gateOpen(s, 'moon')],
    ["His horns, his sword's tip and his back arms can be broken. Each makes part of his fight weaker.", s => gateOpen(s, 'moon')],
  ] },
  { v: '0.64.2', name: 'Fits', lines: [
    'The dash ring only shows while a charge is missing. Once they are all back it flashes and goes away.',
    'In the Forge, TRYING IT ON and WORN no longer run off the window on long lines, and the same for long finisher names.',
  ] },
  { v: '0.64.1', name: 'Sooner', lines: [
    "A boss's music now starts during its entrance, as its name comes up, instead of after the entrance ends.",
  ] },
  { v: '0.64.0', name: 'Dash Dial', lines: [
    'Your dash charges are now a small ring by your head instead of diamonds by your health. It is cut into one slice per charge, so the cuts change when you have more. An empty slice fills round as it comes back, and the count is under the ring. It fades a little while all charges are full.',
  ] },
  { v: '0.63.0', name: 'Red Rope', lines: [
    ["The Gallows Yard has a Red Gate. Red Hale and Hollow have more health, hit harder and fight in new ways. You get 3 tries.", s => redOpen(s, 'gallows')],
    ["Its feat, NEVER HANGED, is earned by beating them without once being caught. It gives the title THE UNHANGED.", s => redOpen(s, 'gallows')],
  ] },
  { v: '0.62.0', name: 'Reprieve', lines: [
    ["The Gallows Yard has a lost party of four, THE TOLLAND PARTY. Find two of them and their memory, REPRIEVE, can be offered: on each floor, and in each boss fight, the first grab, snare or drag on you fails. Find all four for a title.", s => gateOpen(s, 'gallows')],
    ["Reprieve can be gilded: it then stops the first two.", s => gateOpen(s, 'gallows')],
    ["The Hangman's Coat now also slips a monster's grab that drags you in, and the hooks thrown by the Chain Acolyte and the Hookman.", s => !!s.items.coat],
  ] },
  { v: '0.61.0', name: 'Yard Hands', lines: [
    ['Two new monsters in the Gallows Yard. The HOOKMAN keeps his distance and throws a hook on a rope. It does little damage, but it drags you to the biggest enemy near him (or to him, if he is alone). Up close he rakes with the hook.', s => gateOpen(s, 'gallows')],
    ["The PRENTICE is slow and only has small attacks, until he lifts his chopper over his head. That chop hits hard and sticks in the floor for over a second, and while it is stuck he takes 35% more damage. He also shoulder-barges.", s => gateOpen(s, 'gallows')],
    ["Both can be raised as shadows. The Hookman's signature is SHORT HAUL (his hook throw), the Prentice's is BITE DEEP (his big chop). Both have Bestiary pages.", s => gateOpen(s, 'gallows')],
  ] },
  { v: '0.60.0', name: 'Sentence', lines: [
    ["A new shadow socket on the Throne: SENTENCE. Raise either Hale or Hollow to open it. Your heavy attacks wear a boss's parts down faster while it is staggered (50% faster at Common grade, up to 180%). The better grade of the two brothers counts.", s => !!s.bosses.twins],
  ] },
  { v: '0.59.0', name: 'Cut Rope', lines: [
    ["Hale and Hollow can now be raised with Arise. Only the one left standing at the end can rise, so getting both takes a second win where the other one falls first.", s => !!s.bosses.twins],
    ["HALE's shadow hits hard up close: a wide Mow, a Haft Check from level 10, and HEADSMAN as his signature, a long axe drop that deals double to an enemy Hollow is holding. Trait SHARP: after 5 s without attacking, his next hit deals 50% more. Bond THE BLOCK: enemies you knock down stay down longer, and his blows on anything down deal triple.", s => s.shadows.some(x => x.type === 'twinHale')],
    ["HOLLOW's shadow keeps his distance: a long Lash, a Heel from level 10 for anything that gets close, and HOOK AND HOLD as his signature, which holds an enemy in place. Trait LONG REACH: enemies he hits move slower for 2 s. Bond SHORT ROPE: your heavy attacks get the enemy hooked and held.", s => s.shadows.some(x => x.type === 'twinHollow')],
    ["New lines at home from Dagny, Pell and Quill once you have beaten Hale and Hollow.", s => !!s.bosses.twins],
  ] },
  { v: '0.58.0', name: 'Staged', lines: [
    ["Hale and Hollow's fight now has its full staging: how it opens, how it turns, how it ends, and something new when only one of them is left. No spoilers here.", s => !!s.bosses.twins],
    "Fixed: while one twin did a move of his own, the other could try to start a move meant for both of them and stall.",
    "FIGHT AGAIN from a later act skips the opening and starts with both of them in the yard.",
  ] },
  { v: '0.57.1', name: 'Clean Edge', lines: [
    "Your weapon no longer disappears behind your body. Standing, running or sprinting with your back half-turned, it turns out to your side so you can see it, in all eight directions and for both jobs.",
    "Heavy attacks keep the blade in sight as they come down, even with your back to the camera.",
    ["THE VERDICT is now a solid steel blade. It looked hollow before.", s => !!s.items.verdict || matKnown(s, 'coin')],
    ["THE DROP and HEADSMAN come down at an angle, so you can see the blade fall from every side. Your blade stays in view during GALLOWS HOOK too.", s => !!s.bosses.twins],
  ] },
  { v: '0.57.0', name: 'The Verdict', lines: [
    ["Hale and Hollow's broken parts now do something. A split haft shortens Hale's long axe swings. A torn hood makes him slow to turn to his blind side, and a hit to his head from the front is always a critical hit. A bent hook only drags you halfway.", s => !!s.bosses.twins],
    ["Two new link skills. Break Hale's haft to learn HEADSMAN: a held overhead cleave down a long line that wears parts down much faster. Break Hollow's hook to learn GALLOWS HOOK: a thrown hook that pulls a small enemy to you, or pulls you to a big one.", s => !!s.bosses.twins],
    ["Three new pieces at the Forge, made from their parts and the Headsman's Coin they drop.", s => !!s.bosses.twins],
    ["THE VERDICT (weapon): heavy attacks deal more to enemies that are staggered, down, held or slowed. Its fourth heavy attack is THE DROP, which kills a small enemy under a quarter of its health outright. Each job swings it its own way.", s => !!s.items.verdict || matKnown(s, 'coin')],
    ["HANGMAN'S COAT (armour): a grab, hold or drag fails on you, and you take only half of that hit. At most every 12 seconds.", s => !!s.items.coat || matKnown(s, 'coin')],
    ["HANGMAN'S HOOK (charm): a heavy attack drags a small enemy to you, and your next hit on it deals more. Big enemies take Stagger instead.", s => !!s.items.gaff || matKnown(s, 'hookBent')],
    ["Fixed: Hale and Hollow's challenges were mixed up with Thole's, so earning one could tick Thole's instead. One of their challenges is new: Hook the Headsman.", s => !!s.bosses.twins],
  ] },
  { v: '0.56.1', name: 'Both at Once', lines: [
    ["Hale and Hollow both attack now. While one does a move of his own, the other comes at you with his own moves too, instead of only circling. They still wait for each other before a move they do together.", s => !!s.bosses.twins],
  ] },
  { v: '0.56.0', name: 'The Gallows Yard', lines: [
    ['A new C-rank gate, THE GALLOWS YARD: three floors of cell blocks with maps of their own, and its own monsters, music and material (Tarred Hemp).', s => gateOpen(s, 'gallows')],
    ['Its boss is two brothers, HALE AND HOLLOW, sharing one health bar. Hurting Hale burns it from the left, hurting Hollow from the right, and each has his own stagger bar.', s => !!s.bosses.twins],
    ['Left alone, Hale sharpens his axe (his next blow hits harder) and Hollow ties a noose. Any hit stops them. Their buffs show under the bar.', s => !!s.bosses.twins],
    ['Caught in the Sentence, press any attack again and again to break the rope before the axe falls.', s => !!s.bosses.twins],
    ['Five challenges for them, and three parts to break: the haft, the hood and the hook.', s => !!s.bosses.twins],
  ] },
  { v: '0.55.0', name: 'Knocked Down', lines: [
    'Heavy hits now throw you. A hard hit makes you reel back a few steps. The biggest hits knock you off your feet: you go over in the air, land, bounce, slide and get back up. The hardest turn you right over first.',
    'Which way you fall depends on where the hit came from. Hit from behind, you land face down. Nothing can hit you while you are down.',
    'Knocked down, you get back up by yourself after a moment.',
    'GET UP, on your action bar: knocked down, press SPACE to push yourself up on your hands (a push-up face down, sitting up on them on your back), get your feet under you and hop up onto them, the way you hold (or toward your cursor). Then it has a 15 second cooldown. Press it too soon and it says how long is left.',
    "After you get up you can't be knocked down again for 3 seconds (the STEADY mark over your health bar). Hits still hurt and push you.",
    'Every boss move was gone through: big slams, charges and leaps knock you down, heavy swings make you reel, and shots, ticking ground and grabs never knock you down.',
    'New on the Throne: FOOTING, two talents any build can take. Each makes STEADY longer and GET UP come back sooner.',
    "New boon at the Undertaker's fire: STEADY LEGS, STEADY twice as long and GET UP back twice as fast.",
  ] },
  { v: '0.54.0', name: 'Graded', lines: [
    'Fight grades: every boss kill gets a grade from D to SSS, from its Dominance (S at 80, SS at 90, SSS at 97). It shows beside the results.',
    'Your best grade with each boss adds to all your stats: S +1%, SS +2%, SSS +3%. Each boss counts once, so beat it better to raise it. Your stats window and hunter card show the total.',
    'An S or better kill also adds to the chance of the boss rising: S +5%, SS +10%, SSS +15%.',
    'Feats are called challenges now. They work as before: five for each boss, a stat point each and a talent point for all five.',
    'Your best grade with each boss shows in MASTERY and on the gate picker.',
  ] },
  { v: '0.53.0', name: 'Gilded', lines: [
    'Gilded memories: now and then one memory on offer is GILDED, in a gold frame, with its numbers half as strong again. More often in a Red Gate.',
    'If you already hold a memory that can be gilded, the gold card may be yours: taking it makes the one you have stronger.',
    'Gilded memories wear a gold frame on your HUD and in the status window. Rest the mouse on a gold card to compare it with the plain one.',
    'Your HUNTER CARD: your licence, with your rank, level, title, what you have done and your stats. HUNTER CARD in the System window at home.',
  ] },
  { v: '0.52.2', name: "What's New", lines: [
    'This window. It opens by itself the first time a new version starts, and from WHAT\'S NEW on the title screen.',
  ] },
  { v: '0.52.1', name: 'Show Me', lines: [
    'New tutorial tips, each the first time you meet the thing: dash charges, anchors and the portal, being shut in a hall, the fire, fallen hunters and memories, the Undertaker, hazard rooms, champions, buffs and debuffs, enrage, Red Gates and Omens.',
    'Rest the mouse on the boss\'s stagger bar or a part diamond to see what it is and how far along it is.',
    'Every champion close by has a bar at the top now, and the mouse on it says what its powers do.',
  ] },
  { v: '0.52.0', name: 'Short Fuse', lines: [
    'Soft enrage. A boss fight that goes long past its target time makes the boss ENRAGED: it moves and hits 15% harder, and more every 30 seconds, up to 45%.',
    'Go on twice as long and it goes into a FRENZY: 65%, and it barely rests between attacks. The diamond right of its bar fills toward this.',
    'Buffs and debuffs show as small marks under the boss\'s bar and over your health. Gold edge helps, red edge hurts. Rest the mouse on one to see what it does.',
  ] },
  { v: '0.51.0', name: 'Catch Your Breath', lines: [
    'Dash charges: three dashes in a row, then wait for one to come back. A perfect dodge gives one back at once. The diamonds right of your health show them.',
    'The light attack chain deals 70% of what it did. Holding the button was the strongest thing to do; heavy attacks and finishers now carry the damage. Part damage from light attacks is the same.',
    '25 new memories, from dash builds and timed light attacks to statuses with payoffs. Some come with a real cost.',
    'Memory pairs: hold both halves of a pair and its joined memory can be offered, first in line.',
  ] },
  { v: '0.50.0', name: 'Safety Net', lines: [
    'If the game breaks, it says so: KEEP PLAYING, COPY REPORT (send it over) or RELOAD. Your save is backed up first.',
    'The game loads faster on the website.',
  ] },
  { v: '0.49.0', name: 'Pale Wings', lines: [
    ["Eschar's left wing can be broken in his second phase. Breaking it gives PALE WINGS, worn from the new BACK row in the status window at home.", s => bossBeaten(s, 'eschar')],
  ] },
  { v: '0.48.0', name: 'Many Memories', lines: [
    '27 new memories, and every anchor you break offers one too, so a full run gives about a dozen.',
    'Crafting: each boss\'s three parts go one each to its weapon, armour and charm, and one break is enough.',
    ['Feral Pounce now lands on the enemy and pins it, rakes it three times, and springs off, tearing every bleed open.', s => !!(s.items && s.items.tooth)],
  ] },
];

# Ronin General: drops, gear and skills (v0.97.0, uncommitted)

## Files
- js/data/ronin.js (new): GEAR numbers, finishers (WFIN), materials (MATS), items (ITEMS), skills (SKILLS, RNSEAL, RNTHORN).
- js/jobs/ronin.js (new): Player hooks, effects, weapon/coat looks, job finishers (FIN), straw hat back, icons, tips.
- js/boss/ronin.js (edit): 4th part "binding", its break effect.
- js/data/gear.js (edit): `jobFits` so a job-only weapon is shown and forged only by that job.
- index.html: two script tags (after data/vorn.js and jobs/mage-gear.js), ?v=0.97.0.

## Materials
| id | name | from |
|---|---|---|
| rnStone | Ink Stone | keepsake, every win |
| rnGourd | Ink Gourd | gourd break |
| rnInk | Living Ink | arm break |
| rnSilk | Coat Silk | coat tails break (named Coat Silk, since BLACK SILK is already a Gloamblade finisher) |
| rnCloth | Bound Cloth | binding break |

RUN_SALT.temple = 260 (only if no one else set it). No basic gate material added.

## Items
- The Wet Brush (weapon, Gloamblade only; 400 salt, Ink Stone, Ink Gourd): heavy attacks ink what they hit for 4 s; light attacks deal 20% more to inked enemies. Finisher STANDING STROKE: a line 280 long, 5.6x attack, then 0.5 s later the ink stands up as thorns for 2.4x attack (stagger 12, lane 70 wide).
- The Ink Scythe (weapon, Mourncaller only; 400 salt, Ink Stone, Living Ink): heavy attacks ink for 4 s; all damage to inked enemies +12%. Finisher INK CRESCENT: 2.6 rad arc, range 185, 5x attack, then thorns along the arc (2.4x).
- The Ink Coat (armour; 400 salt, Ink Stone, Coat Silk): when a blow hurts you, ink bursts 140 around you for 1.5x attack, stagger 6; 6 s cooldown.
- The Red Seal (charm; 320 salt, Bound Cloth): every 5th hit on the same enemy bursts for 2x attack.

## Skills
- Seal (link skill, from breaking the binding): thrust, range 150, 1.4x attack, 20 mana, 9 s cooldown. Stamps the first enemy hit for 8 s; its next 3 hits each burst for 1.6x attack more.
- Thorn Stroke (from breaking the arm): rush 300, 2x attack, 25 mana, 11 s cooldown; 0.5 s later the path stands up as thorns for 3x attack (stagger 16, 80 wide).

## The binding (4th part)
- RN_PARTS.binding = 0.0008 (416 hp at lab health). Hidden and unhittable except in form 1 while he is down after the Seal mechanic.
- Broken: for the rest of form 1, Ink Stride, The Single Line and their combo hit for half (15/19/16) and Ink Stride leaves no thorns. rnParts challenge (gourd, arm, tails) is unchanged.
- Breaking it gives Seal; the arm gives Thorn Stroke; the coat tails give the STRAW HAT back cosmetic (worn on the back, not the head). None of these in trials; the hat not in lab/watch.

## Verified (live, ?lab=ronin, driven by JS)
- Binding: level-8 test hunter (attack 28) breaks it in 7.2 s of an ~9 s down window; Seal learned; later strides use the half blows and leave 0 thorns (1 when unbroken).
- Seal: stamp lands, 3 bursts of 45 (28 x 1.6), mark removed. Red Seal burst 56 (28 x 2). Thorn Stroke rush 300, hit 56, thorns 84. Ink Coat burst 42, cooldown 6 s.
- Brush: finisher GF_RNINK 157 + thorns 67, light x1.2 on inked. Scythe: MF_RNINK 140 + thorns 67, x1.12 on inked.
- Item lists per job, mats, crafting, Forge words; weapons visible in all 8 facings (shots-gear/04, 05); hat (06, 07); no JS errors.
- tools/check.sh: ALL OK (139 checks).

## Not done / uncertain
- (done, see Weapon sprites below) Weapon looks were palette and blade shape changes only.
- (Skill versions for Seal and Thorn Stroke: done, see below.)
- No tear drawn on the sword model when the binding breaks (only cloth scraps and sound).
- Binding toughness tuned for a weak hunter; check in play.
- Forge tab not screenshotted, only its words read in code.
- Also fixed: tips added to TUT_FIGHT after ui/tutor.js loads were missing from TUTS; now copied over on load.

## Weapon sprites (own drawing, js/jobs/ronin.js only)
- `rnBrushArt` / `rnScytheArt` draw the weapons in place of `hunterSword` (pixel/hunter.js) and `jobScythe` (jobs/look.js), which ronin.js now wraps. They are picked when the look's palette has `blade === BLADES.rnbrush` (Gloamblade, and the base hunter if he ever wears it) or `rnArt: 'scythe'` (added to RN_LOOK.mourn). A weapon lent in a pair skill (`P.lent`) is drawn as before.
- Same hand-to-tip geometry as the game's own sword and scythe, so bladeInSight / SHOW_BLADE work unchanged.
- The Wet Brush: black grip with vermilion cord crossings and a short cord tail off the pommel; the guard a square vermilion seal with pale marks; the blade slightly curved, wet black, then a slow grey wave, then a paper-white edge; a pale point; an ink bead gathers under the point (only when the point isn't raised), hangs, drops 2 px and is gone for a while (28-tick cycle, 1 px steps, no flashing).
- The Ink Scythe: black lacquer snath with a warm grey sheen and five vermilion cord bands, a lacquer butt cap; the blade one brushstroke (a round blot at the heel, a thick wet stroke with a grey sheen on its back, thinning, then three dry-brush streaks fanning out with gaps); vermilion lashing at the head with two hanging cord ends that stir.
- Icons iRnbrush and iRnscythe redrawn to match (seal guard, corded grip, paper edge; banded snath, brushstroke blade with dry streaks).
- Pictures: shots-gear/10-wetbrush.png and 11-inkscythe.png (tools/gear-look.html, all 8 facings; rows stand, run, light 1, heavy 1, finisher), 12-live-brush.png, 13-live-scythe.png (in the Ink Temple, ?lab=ronin), 14-live-closeups.png.
- Verified: gear-look 0 errors 0 cut off; live game no JS errors (after retrying the server's dropped script loads); tools/check.sh ALL OK (139 checks).
- Uncertain: the Gloamblade's violet smoke ribbon and the jobs' ember colours (violet / Mourncaller blue) still play over these blades, as on every job weapon (jobs/look.js, not touched); they partly cover the ink look in swings. The curve flips side when the blade passes vertical (1 px at most). Attack rows in the sheet are drawn without SHOW_BLADE (the tool has no cue), so a few attack facings show the blade end-on, the same as the old look.

## Skill versions (plan 17 section 4.3), added after v0.97.0's gear pass
Two versions each, like every boss skill. Numbers/words: data/ronin.js (VER.rnWide/rnHeld/rnCross/rnBack, MUTS.rnseal,
MUTS.rnthorn, sockets sRnseal/sRnthorn pushed into BRANCHES.skills + TALENTS + SOCKETS). What they do, looks, sounds:
jobs/ronin.js (gearHit/startAttack/doHit/useSkill edited in place; the rest appended: RN_VERS, rnSealVer, rnHeldBurst,
rnCrossLine, rnBackLine, rnVerPoses via a jobUse wrap, Throne places TREES.skills.at [470,408] / [718,408], glyphs, Sfx.add).
Cost and cooldown stay the skill's own (Seal 20 mana / 9 s, Thorn Stroke 25 mana / 11 s).

| skill | version | what | numbers |
|---|---|---|---|
| Seal | A Wide Seal | the thrust's seal is stamped on every enemy within 120 of the first one hit (one after another, 0.05 s apart) | 2 bursts each (plain: 3), 1.6x each |
| Seal | B Held Seal | hits don't burst it; the next heavy attack on it bursts it once | 6x attack x skill, 14 Stagger, waits 10 s (plain total 4.8x) |
| Thorn Stroke | A Crossed Thorns | rush as before (2x); a second stroke 240 long across the middle of the rush at a right angle, 0.08 s later | each stroke 2.2x (plain 3x); an enemy on the crossing takes both |
| Thorn Stroke | B Step Back | no rush damage: steps 180 straight back from the cursor, untouchable 0.3 s; a stroke 320 long from 30 in front of where he lands toward the cursor | thorns 4x after 0.4 s |

Looks, each job (over the ink): Gloamblade black fire (#0e0618/#4a1a8c/#b070ff), Mourncaller pale rings and motes
(#d6c8f0/#ffffff). Wide Seal: an ink ring written round the first enemy, flames round it / a pale ring closing in; thrust
ends with the free hand pressed toward the floor. Held Seal: the seal gets a pale edge; free hand raised; burst = ink
splash + black fire column / pale rings and motes. Crossed Thorns: fire / motes along the second stroke as it is written;
the Mourncaller ends in the reap's follow-through. Step Back: own low pose (weapon held ahead), a mark where he pushes off.
Sounds (Sfx.kit + music samples taiko/odaiko/gmwood/shime/rin, never wc3-library): rnWideSeal, rnHeldSeal, rnHeldBurst,
rnCross, rnStepBack, each with the path's tail. Fight tip rnStamp now speaks of Held Seal / Wide Seal's 2 bursts.
Hidden until owned: the sockets show as ??? / lock until the skill is learned (socketHidden), as the others.
Also: Seal's BURSTS row shortened to "next 3 hits on it, 8 s" so a version row fits above the version buttons.

### Verified (live, ?lab=ronin, tools/ronin/ver-shot.html + ver-shot.sh, driven by JS; atk 28, crit 0, 5 held fanglings)
- Plain Seal: thrust 42, 3 bursts of 45 (=134). Wide Seal: 3 of 5 sealed (the two 150 away not), 2 bursts each (90) on all 3.
- Held Seal: 4 light hits burst nothing (n stays 3); heavy attack -> RNHELDBURST 168 dealt (6 x 28), seal gone. Thorn
  Stroke's rush (a finisher-flagged skill echo) does NOT set it off (fixed: needs kind 'smash').
- Thorn Stroke plain: rush 56, thorns 84. Crossed: rush 56, centre enemy 2 thorn hits of 62 (2.2 x 28), both side enemies
  on the cross 62 each. Step Back: moved +178 back, iframes 0.3, no rush hit, thorns 112 (4 x 28) on the one ahead.
- Mana 20 / 25 spent, cooldowns 9 / 11, both jobs; no JS errors across both jobs x both versions (window error hook);
  all five sounds play with an AudioContext, no exceptions.
- Shots: tools/ronin/shots-ver/01-06 (each version, both jobs), sheet.png (crops), 07 Throne with skills unknown (???),
  08/09 Throne panels, 10/11 Skills window (tools/ronin/ver-ui.html).
- tools/check.sh ALL OK (139).

### Uncertain / not done
- Third ideas not built (2 versions is the rule): Seal on a perfect dodge; Thorn Stroke's thorns standing as a wall.
- Poses are mods of each job's Vital Thrust / Severance (Mourncaller's cross ends in the reap); not hand-tuned per facing.
- The Gloamblade's base Thorn Stroke already has a tall violet flame trail (not from this pass); Crossed Thorns adds the
  same along the second stroke, so the cross can look busy. The screen dims during Thorn Stroke and Step Back as it does
  for the plain skill.
- No Twin Versions (BOTH) for these, as for the other boss skills outside TWINABLE.

## Ink on the autos (user 2026-12-09: "ink effects to attacks too, just the autos maybe")
Looks only, no number or timing changes. Code: the last section of js/jobs/ronin.js ("the brush and the scythe write
their swings in ink"), plus a two-line hook in js/jobs/look.js (`P.inkBlade`, set only in RN_LOOK's two palettes).
- When: `rnInkSwing(P)`: the hunter is in a light ('light') or heavy ('smash') attack, Gloamblade wearing rnbrush or
  Mourncaller wearing rnscythe. Skills, echoes, pair skills, shadows untouched.
- Swing: FX.slash is wrapped; for these swings the slash still goes into FX.slashes (so depthSlices draws it at his depth
  and it lives its own time, 1.5 s light / 2.1 s heavy) but carries `rnInk`, and the FX.drawSlashes wrapper draws it as
  one brushstroke (inkStroke from boss/ronin-ink.js, the boss's own bristle brush) along the slash's arc/thrust instead of
  bands of light: thin start, swells mid-swing, dry-brush split and a flick of drops off the end, 1-2 drips; written at the
  slash's own easeOut speed, follows him while it is cut, then dries grey and flakes (RN_SWING: light hold .1 dry .3 fade
  .38; heavy .2/.42/.5, wider). Heavy strokes also lay a short wash (InkWash, 1.4 s) on the floor where the cut strikes
  (the part straight ahead of him, not the arc's end) plus 3 drops.
- Dark floors: while wet the stroke gets a pale grey rim (1 px at alpha .4 on the temple's gravel, 2 px at .75/.34
  elsewhere; `rnPaleFloor()` = Ink Temple boss room). Floor ink (washes, drops' blots) rests at tone 6 on the gravel, 3
  elsewhere (RN_FLOOR_TOP set around each RnSwingInk's step).
- Sparks thrown off the blade (player.js bitBurst right after the slash) become 3 (light) / 6 (heavy) ink drops that land
  as blots/comets; their floor marks dry in ~1.5 s (shorter than the boss's).
- Hits (gearHit wrapper): a splash of 4 / 7 drops off the target the way the blow went; heavies a small blot under it.
  The game's hit marks in that frame take ink colours: the hit line paper-white with a black edge, the sparks paper/grey/ink,
  the blue burst grey (crit gold, the pale-blue from-behind marks and the numbers unchanged).
- look.js: no violet smoke ribbon and no job embers/glow along these two blades (a lent pair-skill weapon is as before).
- Cost: same frame times with and without the brush over a LLLLH x2 run in the lab (median ~6 ms, p95 ~10 ms).
- Films (tools/ronin/ink-film.html + ink-film.sh, new: films the real game with held fanglings, presses fed in order,
  any boss lab's floor; calm=1 keeps motes at 0): shots-gear/ink-attacks/brush-light.gif, brush-heavy.gif (Nightfall,
  then LLLL + Standing Stroke), scythe-light.gif, scythe-heavy.gif (Hand Off, then LLLL + Ink Crescent),
  dark-floor-thole.gif (Thole's stair, LLLL + Standing Stroke).
- Verified: no JS errors; tools/check.sh ALL OK (139); tools/ronin-fight.html ALL OK: 64 checks.
### Uncertain
- The jobs' own move effects still play over the ink: the Gloamblade's Nightfall fire wall, Kindled fire (full motes;
  the films keep motes at 0), the shadow arm's claws and Pierce's violet lance, the Mourncaller's threads/pins. They are
  the moves' identity and some show reach, so they were left; Nightfall's wall covers much of the heavy's stroke.
- The stroke is drawn in the plane the slash was cut in at the start of the swing (it follows his position, not later
  turns of atkAng during the sweep).
- The pale rim on dark floors reads but is subtle at 1x; the dried grey reads well. The test fanglings stack close in
  front of him in the films, which hides part of the strokes.

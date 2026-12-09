# The Ink Temple: its own floors and monsters (plan 19 section 4)

Built 2026-12-09 as part of v0.97.0. Not committed.

## Files
- `js/boss/temple-floors.js` (new): the floors, the drip hazard, the ink pools (`TmPool`), `Dungeon.GATES.temple`, `ROADS.temple`, the `WET INK` tip.
- `js/monsters/temple.js` (new): the four monsters, their sounds (`Sfx.add`, tm* names) and their entries in SHADOW_DEFS, SIGS, ASPECTS, PORTRAIT_AT and BEASTS.
- `js/boss/ronin-gate.js`: TEMPLE_ROOMS now holds the temple's own art and mixes (only these four monsters, xp 560/600/650). The boss line and GATES.temple are unchanged.
- `index.html`: two script tags after ronin-gate.js (`?v=0.97.0`).
- Test tools: `tools/ronin/temple-test.html`, `tools/ronin/dom.sh` (the page's text), `tools/ronin/tshot.sh` (a picture). Shots are in `tools/ronin/temple-shots/`.

## Floors
Shapes are ones no other gate uses: procession, cloister, courts. Each place is the shared kennel room, repainted into the temple. The floor, back wall, recesses and eaves are repainted. Props are swapped for temple furniture that uses the layout's own collision. The kennel chains are removed.

1. **Outer stairs** (`tStair`): pale granite steps with nosings and risers, worn paler up the middle, with pine needles and red leaves. The recesses are open arches onto sky, misty ridges and pines, with a red rail. It has stone lanterns, and pines in stone planters where layouts have broken columns.
2. **Scriptorium** (`tScript`): pale cedar boards with dry grey ink stains (safe). The recesses are scroll racks. It has paper lanterns and writing desks. Drying lines hang between the side posts, about 20 on a floor.
3. **Sword garden** (`tGarden`): pale gravel raked in waves, and in rings round mounds and stones. The niches each hold one planted sword. It has stone lanterns, and gravel mounds with three planted swords.

Every floor has red lacquered posts on stone feet and a tiled eave.

## Hazard: the drips (scriptorium only)
- About 45% of the scrolls on the drying lines are ink-soaked: black from halfway down, with a drop gathering at the bottom.
- Every 0.5 to 0.85 s, a soaked scroll within 380 units of the hunter drips.
- **Warning:** a red circle (radius 40) fills for 1.0 s, using the standard warning look. The drop falls for the last 0.32 s.
- **When it lands:**
  - it hits the hunter for 16 (the road spike of 27 × 0.6);
  - it hits monsters for 20% of their max health.
- **Wet ink:** stays for 3 s and slows anyone standing in it by 40%.
- **Drying:** it goes grey and safe over 1 s.
- **Tip:** a first-time tip, `TUT_FIGHT.tmDrip` ("WET INK"), gives these exact numbers.

## Monsters

Each has its own Brute skeleton (Ink Spirit: Eel rig) with the elbow `[-0.75, 0.12, -0.9]`, plus its own arrival, idle habit, death and sounds. Sounds are built from the music's rin, gmwood, taiko, shime and gong samples, never wc3-library.

Ink they throw uses the floor's `TmPool`: it is warned first, hits as it lands, stays wet and slows by 40%, then dries. As shadows, their ink is purple and hurts enemies.

In the move tables, "×" is a multiple of the monster's damage. Shapes are given as:
- cone: angle in radians, then reach;
- lane: length × width;
- circle: radius.

### Sword Pupil
hp 230, damage 15, xp 46, speed 150.

| Move | Wind-up | Shape | Hit | Notes |
|---|---|---|---|---|
| cut | 0.55 s | cone 1.4, reach 125 | ×1.0 | |
| pass | 0.85 s | lane, length = distance + 110 (230 to 430), width 52 | ×1.15 | Runs through the hunter and stops past him. |
| flick | 0.75 s | three circles of radius 46, in a fan 170 to 380 out | ×0.8 | Ink stays 1.6 s. |

### Brush Monk
hp 210, damage 13, xp 44.

| Move | Wind-up | Shape | Hit | Notes |
|---|---|---|---|---|
| stroke | 0.95 s | lane 360 × 56 | ×1.0 | Painted from him outward; wet for 2 s. |
| sweep | 0.65 s | cone 2.6, reach 150 | ×0.9 | |
| jab | 0.45 s | lane 150 × 48 | ×0.75 | |

### Ink Spirit
hp 250, damage 15, xp 52. Rooted in its own pool.

| Move | Wind-up | Shape | Hit | Notes |
|---|---|---|---|---|
| lash | 0.65 s | cone 1.0, reach 175 | ×1.0 | |
| flow | 0.6 s | circle 84 | ×1.2 | Range 170 to 1400. Sinks and comes up under the hunter; the warning fills over the second half of its 1.5 s. Leaves wet ink for 2 s. |
| burst | 1.0 s | circle 140 | ×1.1 | Leaves wet ink of radius 100 for 1.5 s. |

As a shadow it follows the hunter under the floor.

### Seal Bearer
hp 500, damage 20, xp 80. Heavy, cannot be shoved.

| Move | Wind-up | Shape | Hit | Notes |
|---|---|---|---|---|
| stamp | 1.1 s | square 120 × 120, 110 to 210 ahead | ×1.5 | |
| sweep | 0.8 s | cone 2.2, reach 165 | ×1.1 | |
| ram | 1.0 s | lane, length = distance + 100 (200 to 380), width 74 | ×1.2 | Runs through and out past. |

### Their other entries
- **Shadows:** Sword Pupil and Brush Monk cost 2; Ink Spirit and Seal Bearer cost 3.
- **Signatures:**
  - Clean Through (pass)
  - Long Stroke (stroke)
  - Undertow (flow)
  - Sealed (stamp)
- **Aspects:**
  - agi +1
  - int +1
  - mana +10
  - stagger +3%
- **Bestiary:** shown only once met (the existing rule).

## How it was checked
- `tools/ronin/temple-test.html`: 100 of 100 checks passed. It covers:
  - the gate and the road;
  - all 3 floors × 3 seeds build with no errors, and only the scriptorium has drying lines;
  - each monster's kit, shadow, signature, aspect, bestiary entry, portrait and sounds;
  - each monster drawn in all 8 facings, and every move in 8 directions, with no errors;
  - every move lands;
  - no move ends inside the hunter (the spirit's flow is exempt: it comes up under you, like the eel);
  - pass and ram end past the hunter;
  - ink slows by 40%, then dries and is gone;
  - drips are warned, land, hurt and slow the hunter, and hurt monsters;
  - the tip text;
  - every monster fights as a shadow.
- `?flow`: floor 1 → floor 2 (built through the loading card, 20 drying lines) → floor 3 → room 3 with the Ronin. No errors.
- Pictures:
  - floors: `floor0-wall.png`, `floor1-wall.png`, `floor1-drips.png`, `floor1-drips2.png`, `floor2-wall.png`, `floor2-mobs.png`;
  - each monster idle in 8 facings: `idle-*.png`;
  - one move each in 8 facings: `pupil-pass.png`, `monk-stroke.png`, `spirit-lash.png`, `seal-stamp.png`.
- `bash tools/check.sh`: ALL OK (139 checks) on the final code. The python server it starts sometimes fails to load scripts under load, giving random "X is not defined" failures; when that happens, run it again.

## Not done / worth a look
- The sounds have not been listened to.
- The red posts are lit by the kennel's wall lamps, so they glow a little at the top.
- The garden's raked rings only show in layouts with mounds or fire stands.
- No Arise scenes were made for these four. They are small monsters, so the generic Arise applies.
- Only one move per monster has been looked at in all 8 facings. The rest are checked for errors only.

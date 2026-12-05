# Gravecaller · the score (plan 13)

Written 2026-12-05. The user heard the first real-instrument tracks ("sounds way better") and asked for all the music:
every place, every gate's floors as menacing, action-packed fight themes, and every boss with a phase 2 that is "a
more dire / intense version of the phase 1 theme" with an epic transition. Before composing, they asked for research
into acclaimed boss music; the raw findings are in docs/plan/music-research/ (phase-changes.md, creatures.md,
knights-duels.md). This file turns them into decisions. Engine: js/core/score.js; songs: js/music/*.js; samples:
music/samples (VSCO 2 CE, CC0; Fluid R3 GM, CC-BY); listening page: tools/area-music/; checker: tools/score-check.js.

## Rules every boss follows (from the research)

1. **Phase 1 leaves room** (Kitamura: phase 2 "very rarely calms down"). No top-register brass, drums not at full,
   timpani held back. Its theme is one short cell of 3-5 notes in the middle register (horns, cellos), so phase 2 can
   push it up to trumpets, down to trombones and tuba, double or halve it.
2. **Phase 2 is the same theme, angrier.** Use the most common moves first: add layers (drums, brass, cymbals,
   bells), move the melody up or to a new instrument, faster rhythm (a real tempo rise of 6-14 bpm is fine), quote an
   older motif (the hunter's call, below, or the boss's floor motif), change character where the story asks (Thole),
   a key change up a semitone or a minor third at the turn.
3. **The switch** waits for phase 1's next bar line (the engine does this), then plays the boss's rise (2-4 bars):
   either a build bridge (low end out, drums up, brass climbing; Soul of Cinder) or a drop then a hit (near silence or
   one held tremolo, then gong, bass drum and full brass; Gael). Phase 2's first section is a 1-2 bar IMPACT that plays
   once; the loop starts after it.
4. **Relentless, not tiring**: one steady ostinato under everything; the melody changes instrument every 8 bars; a
   breather every 32-48 bars (same pulse, thinner, harp or piano); loops of 45-90 s ending on a cadence.
5. **No choir**: unison horns and trombones as the chorale voice; organ for a cathedral wash; high violins with oboe
   or shakuhachi for a solo wail; bells and gong for ritual weight; cello-tremolo clusters for dread.
6. **Mix**: contrabass, tuba and bass drum share the root; timpani and taiko in different rhythms; crashes only on
   section downbeats; brass and strings in separate registers; leave a mid-range gap for the game's sound effects.
7. **Shamisen and koto** don't play Western chord arpeggios: unisons, octaves, fifths and their own scale; double the
   shamisen for accents (Sekiro's layering).

## The FromSoftware rework (2026-12-05)

After hearing the score's plan, the user asked for "more of THOSE vibes": Dark Souls, Bloodborne and Elden Ring. They added that the music should have choirs, pianos and violins. The research is in music-research/fromsoft-bosses.md and fromsoft-places.md. These rules replace rule 5 ("no choir") above and override the rest wherever they disagree.

**Instruments added:**
- gmchoir: choir "ahs", A2-C6, block chords.
- gmoohs: choir "oohs", C3-D#6. A single line works as a wordless solo voice, the soprano lament.
- gmtubes: tubular bells, G3-C#6.
- gmharpsi: harpsichord.
- gmtrem: string tremolo, G2-G6.
- gmmbox: music box, C4-C7.

Every boss, and the title, uses choir, piano and violin somewhere.

### Bosses
1. **Triple meter for at least half the bosses**, 3/4 or 6/8 (barLen 12). 6/8 should feel like a heavy sway.
2. **Harmonic minor**:
   - the major V and the raised 7th;
   - diminished sevenths, often borrowed;
   - the augmented III+;
   - the Neapolitan ♭II before the cadence;
   - VI to V or VI to i as the cadence;
   - sus2 and sus4 for colour, and pedal points;
   - now and then, a sudden flash of a far key.
3. **The bass moves by step through inversions** (i64, VI6, V65), not root to root.
4. **One long, singable melody per boss** on brass or violin, restated with new scoring each time. No riffs.
5. **Open thin**: a solo violin, a bell, a lone voice (gmoohs) or one piano chord, then layers. The full choir waits for the escalation, and phase 2 is where it is fullest.
6. **The choir sings block chords doubling the brass**, never the lead tune:
   - low men's chant (gmchoir, A2-D4) for menace;
   - a high single "ooh" line for grief.
7. **Percussion punctuates instead of grooving**:
   - timpani rolls, tutti stabs, and tubular bells and gong on phrase downbeats;
   - no 4/4 backbeat under everything (Chiyo and the serpent may keep taiko, as Sekiro does);
   - rests are part of the music.
8. **Phase 2 is a new cue**:
   - faster, often a new meter or a new key;
   - the choir full, the violins high;
   - an earlier theme back as a story beat.
   - The rise and IMPACT stay, now with choir and tubular bells in the hit.
9. **Piano**: low octaves as the hammer under stabs, a lone high line for sorrow (Gwyn), or a repeated note as a clock.
10. **Bloodborne colour** for the gothic and Victorian bosses (Rourke, Eschar, Matron Silk):
    - strings first: stabbing, tremolo, waltz;
    - harpsichord;
    - a soprano "ooh";
    - no organ.
11. **Dark Souls cathedral colour** for the sacred and knightly bosses (Bell Warden, Vael, Thole): organ, men's choir, brass chorale.
12. **Elden Ring weight** for the beasts (Ashfang, the serpent): bigger drums that still mark the harmony, men's choir and bells.

### Places
- **Gate floors get two songs.**
  - `gate-<id>-hush` plays while exploring:
    - a drone on the gate's tonic;
    - the cave sound;
    - a choir "ooh" swell every 30-60 s;
    - a far bell;
    - fragments of the gate's motif on solo violin or piano;
    - long silences;
    - very quiet, pp to mp.
  - The fight theme `gate-<id>` swells in (in: 1.5) when enemies come within reach.
  - It ebbs out (out: 4) a few seconds after the last one near the hunter falls. The game does this switching (core/music.js).
  - The fight themes keep their drive but take the boss rules above: harmonic minor, stabs, choir on escalations, triple meter where it fits, and less steady groove.
- **title**:
  - It opens with a lone voice or solo cello over an organ pedal.
  - The hunter's call follows on strings, then again with choir "oohs" and soft brass.
  - A full climax with timpani and tolling bells, then a drop to the lone voice.
  - It ends on iv6/4 or an open fifth, never a clean V-i.
- **opening**:
  - A low drone with sparse bell tolls.
  - A choir swell at each reveal, and harpsichord for an old-world colour.
  - It builds in steps to brass and timpani, then cuts out.
- **home**, Firelink's recipe:
  - 54-60 bpm, minor, i - #vii°7 - i - iv6/4 - V6.
  - Strings, harp, piano and a slightly flat music box.
  - No percussion, no brass.
  - Whole bars of rest at phrase ends.
- **yard**: Dorian, 3/4, about 84; solo strings, harp, a light drum and a flute or shakuhachi line; no choir.
- **won**:
  - The boss music cuts (cut: true).
  - Then a deep boom (timpani, bass drum, gong) and one choir-and-strings chord, minor add9 or a bare fifth, swelling and fading over about 5 s.
  - Then silence. No fanfare.

## A motif shared across the game

**The hunter's call**: four notes, scale degrees 1-5-♭6-5 (in D minor: D A B♭ A). The title states it; the opening
whispers it; home can hint it; a boss's phase 2 can quote it once (the hunter's own theme pushing back, as Gwyn's
theme returns in Soul of Cinder). Gate floors don't use it.

## Every song

| id | what it is | the plan |
|---|---|---|
| title | the title screen | D minor, 4/4, ~76. Solo piano lament (Gwyn's restraint), then horns state the hunter's call over strings, a swell to full orchestra, back to piano. |
| opening | the opening scene | Slow and sparse: held strings, harp, the call on low flute, a far bell. |
| home | home | Done ("Lamplight"). |
| yard | the training yard | A drill: snare march, pizzicato, horn calls, D major/Mixolydian, ~112; light, not menacing. |
| won | a boss falls (once) | Shadow of the Colossus: not a trumpet victory; a brass swell into a major chord, then sad violins and harp, ~10 s. |
| gate-kennel | Ashen Kennel floors | Done ("Gate Hunt"). |
| boss-ashfang | wolf, first boss | The Sif model: 6/8 (barLen 12), ~160, D minor sliding to Phrygian dominant (D Eb F# G A Bb C). A four-note howl motif on unison horns sliding up ('/'), trombone swells; the chain as a low piano cluster and a fading snare roll; the burning mane as rising string tremolo and spiccato. Phase 2 never pulls back: up a semitone, trumpets on the motif, timpani on downbeats, doubled bass drum. Rise: a drop then a hit (one bar of cello tremolo and a lone howl, then the build). |
| gate-chapel | Drowned Chapel floors | A menacing march over an organ pedal: strings hammering, bells on the hours, harp and soft marimba for water. |
| boss-bell | the Bell Warden | Bells from strings (repeated high string notes as raging bells) and real tolls (rin, glock, low piano, gong) on beat 1 of every 4-bar phrase, the hours; C and F# bells (a tritone). Phase 1: strings and low brass only, a heavy 4/4 march ~96 (hold the organ back, as Bloodborne does). Phase 2: the full organ arrives, holding a suspension that won't resolve, ~108, the tolls doubled. |
| gate-silk | Silk Hollow floors | Pizzicato and koto ticks in irregular groups, silence as rhythm, cello-tremolo swells, then driving. |
| boss-matron | Matron Silk | Skittering spiccato in 3+3+2, marimba and koto tremolo with clashing seconds, two ostinatos of different lengths (7 against 8) sliding like legs; the web as harp and glock stuck repeating; venom as clarinet and bassoon a semitone apart; her wail as high oboe over low trombones. Phase 2 (the brood): a second faster skitter layer, snare rolls, faster in steps (sections getting denser). |
| gate-grove | Drowned Grove floors | A string pedal, taiko, contrabass pizzicato like frogs, a shakuhachi phrase now and then, then driving. |
| boss-serpent | the Living Sheath | The Great Serpent and Rykard models: phase 1 slow (~66) with one continuous string line that keeps growing; a low brass and bassoon chant on a narrow modal line; shakuhachi bends and breath for the slither; layered shamisen as the blade, kept off chord changes; koto slides up for strikes; harp and low piano for water. Phase 2 like Rykard: eerie into frenzy, double time (~132), frenzied strings, heavy brass chant, taiko and giant drums pounding. |
| gate-hall | Hall of Broken Oaths floors | A chaconne: a repeating low bass under organ and marching strings, bells far off, building. |
| boss-vael | Vael, death knight | A slow brass chorale (trombones, tuba, horns) that collapses onto a tritone where a hymn would resolve: the broken oath. Chains: snare rim, low piano clusters on a limping 7/8 (barLen 14), a contrabass and timpani ostinato like a gallows creak. The kneel: one long organ chord and a timpani roll, then a gong. Phase 2: the same chorale at double speed over a march, trumpets with hammered dissonant stabs. |
| gate-stair | the Long Stair floors | Strings climbing a step each phrase, the knight's motif on a lone horn, pizzicato footsteps, then driving. |
| boss-thole | Thole, corrupted knight | Rewritten 2026-12-05: the user found the two-motif version heroic ("not cheerful and prideful") and asked for solemn, a bit scary, piano, both phases. Now "Lament": G harmonic minor, 3/4, 84 bpm, a 16-bar theme over a lament bass (a half step down a bar) opening with the Long Stair's D-C-Bb-A; the piano alone over a timpani heartbeat, then cellos with the piano ticking like a clock and the men's choir, then the thing (basses and low trombones creeping up in half steps under diminished chords, low piano clusters, a sinking soprano), then the whole theme with choir and organ. No major key, no trumpet tune. Phase 2 "Requiem": A flat minor, 3/4, 126 bpm, running piano sixteenths, the theme on violins and a soprano, the thing in trombones and tuba, the top in piano octaves with the full choir. |
| gate-garden | Unswept Garden floors | Done ("Petal Raid"). |
| boss-chiyo | Chiyo | Written new 2026-12-05 after the user threw out two versions ("so much like a pokemon battle", the opening worst; then "scrap it and start anew" after studying Japanese games). Research: music-research/japanese-bosses.md (Tsukuyomi, Malenia, Sekiro, Ghost of Tsushima, Muramasa, Okami; both old versions had Pokemon's battle skeleton: a half-step bass in 3+3+2, a constant fast layer, a drum roll into the loop). Now "Still Blade": 6/8, slow sway; one long tune in the D in scale on solo violin with the shakuhachi as its shadow, D harmonic minor plus the Neapolitan E flat, one chord a bar; koto rolls and shamisen strikes in scale only; violas circling for danger; drums only end phrases; a temple bowl and silence open it and every sheathe. Rise: the piano alone with her tune, the C sharp in it for the first time, a bowl, a bar of silence. Phase 2 "Unsheathed": an E flat blow falling to a bare D, then the tune hardened and massed (long-short low floor, taiko on both beats, octaves, full choir, a dialogue of her thin old voice against the low choir and brass, stacked shamisen, bells at the climax). Then "a bit more upbeat, slightly": 100 and 114 bpm (were 90 and 102), a koto lilting in eighths through the chords and a soft taiko with a pickup into each bar. |
| boss-eschar | Eschar | Castlevania: minor, organ, harp and strings; two short germs developed at different pitches; one outside note making a tritone; long chords held for suspense. The transformation rise: cello tremolo, cymbal swell and bass-drum roll, then everything cuts for a beat, then the whoosh lands on a full organ chord and a gong; the sword pickup a bright trumpet and glock hit. Phase 2 like One-Winged Angel: a march ostinato with hammered dissonant chords, horn fanfares, tritone bass, the phase 1 germ returning as a brass hymn at the climax. |
| boss-rourke | Rourke, the Last Gun | Morricone: a two-note howl motif; each instrument a character (shakuhachi or low flute whistling, shamisen/koto with pizzicato bass for guitar, oboe for harmonica, solo trumpet for the degüello call, snare rim for castanets). Phase 2 builds like Il triello: a layer every few bars, faster, the key lifting. High Noon inside phase 2: a section cut to held high strings and a music-box tune (glock, harp, small bells), three tolls (bells and gong) with the orchestra swelling between them, silence, then the final drive. |

Red bosses play their phase 2 from the start. Each phase 2 should quote its boss's floor motif or the hunter's call
at most once per loop.

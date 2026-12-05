# Gravecaller · the user's own music

Written 2026-12-05. The user said: "ill add my own music later so make sure theres plan for that". The code-made
score in v0.43.0 (`js/core/music.js`) is a stand-in until their tracks arrive. This is how their tracks go in. It
isn't built yet, and is built when they send the first track.

## What they'll need to send

- **One audio file for each place.** MP3 or OGG works in every browser; WAV also works but is large. Any length;
  it loops.
- **Which place each file is for.** These are the places the game already knows:

  | Name | When it plays |
  |---|---|
  | `title` | The title screen and the bestiary |
  | `opening` | The opening scene on NEW GAME |
  | `home` | Home and the training yard |
  | `gate` | A gate's floors (one track for all gates, or one per gate: `gate-kennel`, `gate-chapel`, `gate-silk`, `gate-hall`, `gate-stair`, `gate-garden`, `gate-grove`) |
  | `boss` | A boss fight (one for all, or one per boss: `boss-ashfang`, `boss-bell`, `boss-matron`, `boss-vael`, `boss-thole`, `boss-eschar`, `boss-chiyo`, `boss-serpent`, `boss-rourke`) |
  | `red` | A Red boss fight (one for all, or `red-ashfang` and so on) |
  | `won` | When a boss falls (plays once, doesn't loop) |

  New places can be added: an exam, the Roll, a boss's second phase, a shop.
- **Optional:** where the loop starts if the track has an intro (a time in seconds), and how loud each one is
  next to the others.

## How it will work

1. The files go in a `music/` folder beside `index.html`, named as in the table (`music/home.mp3`,
   `music/boss-vael.ogg`).
2. `music.js` gets a list of the files there. When the game asks for a place, the most specific file wins:
   `boss-vael`, then `boss`, then the code-made theme. So tracks can be added one at a time, and any place without one
   keeps the stand-in.
3. Files play through an audio element routed into the MUSIC volume, so the slider, master volume and mute-when-away
   all work the same. Each track loads when first needed, not at start-up.
4. Changing place fades out and in, as now. A track with a loop point plays its intro once, then loops from there.
5. An option under SOUND: **MUSIC: YOUR TRACKS / BUILT-IN / OFF**, in case they want to compare.
6. `tools/music.html` lists each place, which file it would play, and plays it.

## Things to decide when the tracks arrive

- **Rights.** Only tracks the user made or has the rights to put in a public game, since the game is on a public site.
  The build won't fetch music from anywhere else.
- **File size.** The site serves everything; a full score as MP3 is a few tens of megabytes. If it's large, tracks
  load as needed (point 3).
- **Fight intensity.** Whether a boss track should change in phase 2 (a second file, or the same track louder).
  The code-made score doesn't do this yet either.

> **CLOSED (2026-12-09, plan 21 build 10).** v0.22.0 shipped long ago and the gear has been reworked since (one part
> per boss in v0.99.8). Nothing below is still to do: salt tuning and finisher looks belong to later passes, and the
> old test pages it names are workshop files. Kept only as a record.

# v0.22.0 "The Fourth Cut": what's left (as of 2026-12-02)

The gear rework from the user's handwritten notes is built but **not committed or pushed**. The design and the user's
decisions are in `05-progression-gear-jobs.md` section 5b. Backup of the build before it: `_backup/v0.21.0-before-gear-rework/`.

## Done and tested
- Chance drops (salt + each gate's basic material, per-room ceilings), keepsakes at 30% +10% per miss (hidden from the
  player), new recipes, armour's 6% guard, six weapon L×4 heavy finishers, three new weapons (Widow's Needle, The Long
  Watch, Red Pinion), 17 new icons, re-laid-out Forge, save version 11 (old hidden parts become materials).
- `tools/gear.html`: 343 checks, 0 bad. `parts.html`: 103, 0 bad. `talents.html`: 0 bad on this build.
- Tests run headless with Chrome: `chrome.exe --headless=new --enable-logging=stderr --v=0 --user-data-dir=<temp> http://localhost:8123/tools/<page>.html`
  and grep the output for `CONSOLE`. (The browser pane throttles when hidden.)

## Still to do
1. **Fix `tools/play.html`'s Forge check.** It expected 10 items with rows 40 tall. Now there are 13 rows, 32 tall
   (click at `r.y + 16`). A `sed` to update it was interrupted, so check the file first, then rerun the test.
2. **Tune salt per run with a bot.** The old rule paid about 120 salt for a kennel run. The numbers to tune are
   `DROPS` in `js/data/gear.js` (`salt` chance, `perXp`, `basic` chance, `cap`, `floorCap`).
3. **Look at the six finishers on screen**, and take screenshots or a filmstrip for the user. Feral Pounce has its own
   air pose. Last Watch uses the Heavy Cut body plus its own floor wave. Great Toll, Oathbreaker, Widow's Line and Bloodwing
   reuse the Toll, Riposte, Vital Thrust and Crescent Reap bodies with new effects. Maybe give them their own poses if they
   look too familiar.
4. **Rerun the older suites** (Thole, `eschar-fight`, `soak`, screens, showcase, timeline), and check that bot boss fights
   with no gear still match v0.21.0. (`dropLoot` returns before any random roll in boss rooms, so they should.)
5. **Known flake from v0.21.0:** tests that place the hunter at (600, 700) in the kennel sometimes land in a wall of the
   random dungeon floor. The talents and gear tests can fail at random because of it. Use `{ gate: 'hall' }` in those tests.
6. **Not in this build:** new armour sets for Silk, Thole and Eschar (each needs a full redraw in eight facings), and
   Chiyo's items (her parts are still saved quietly as `chiyo.*`).
7. **Then:** update `04-build-order.md` with an "As built (v0.22.0)" entry, let the user play, and **push only on their go-ahead**.
   Add files by name: never `tools/`, `js/render3d/` or the spoilers file.

## After this build
Jobs come next, from the same notes. After Eschar, the player chooses one of two jobs: a shadow-focused one ("Necromancer",
needs a better name) or a blade powered by shadows ("Shadowblade", needs a cooler name). The choice is locked, with a
costly switch in the hub, and talents stay. The old three-job plan in section 6 of `05-progression-gear-jobs.md` is replaced by this.

## Jobs, added on top (2026-12-02)
The user said "put them in the game": both jobs are now in this same unpushed working tree (`js/jobs/`, `art/jobs/`, see
`07-hunter-look-and-jobs.md` section 10). When committing, add `js/jobs/` and `art/jobs/` by name too. Run
`python tools/jobs/livecheck.py` after any change to the Player, skills or talents.

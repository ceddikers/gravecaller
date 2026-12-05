// Checks the score without a browser: node tools/score-check.js [song ids...]
// Loads core/score.js and every js/music/*.js, compiles each song (and its rise), and reports: instruments with no
// samples, notes further than 5 semitones from the nearest recording (they'd sound stretched), notes that start
// past their section's end (a line longer than its bars), mix entries missing, a p2 that doesn't exist, a phase 2
// with no rise, and how long each song is. Exit code 1 if anything is wrong.
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
global.window = {};
const src = fs.readFileSync(path.join(root, 'js/core/score.js'), 'utf8') + '\n;globalThis.Score = Score; globalThis.SONGS = SONGS; globalThis.Mu = Mu; globalThis.SEAT = SEAT;';
eval(src);
// every '|'-marked bar of a seq line must add up to the bar length, and a whole line to whole bars
let building = null; const shortBars = [];
const seq0 = Mu.seq;
Mu.seq = function (str, inst, bar, o = {}) {
  const bl = o.barLen || 16, bars = str.trim().split('|').map(b => b.trim().split(/\s+/).filter(t => t && !Mu.DYN[t]));
  let total = 0;
  bars.forEach((b, i) => {
    const sum = b.reduce((a, t) => { const m = /^[^.]+\.([\d.]+)/.exec(t); return a + (m ? +m[1] : 0); }, 0); total += sum;
    if (bars.length > 1 && Math.abs(sum - bl) > 1e-6) shortBars.push(`${building}: ${inst} line bar ${i + 1} adds up to ${sum}, not ${bl} ("${b.join(' ').slice(0, 50)}")`);
  });
  if (bars.length === 1 && total % bl && total > bl / 2) shortBars.push(`${building}: ${inst} line adds up to ${total}, not whole bars of ${bl}`);
  return seq0(str, inst, bar, o);
};
for (const f of fs.readdirSync(path.join(root, 'js/music')).filter(f => f.endsWith('.js')).sort()) {
  try { eval(fs.readFileSync(path.join(root, 'js/music', f), 'utf8')); } catch (e) { console.log(`ERROR loading js/music/${f}: ${e.stack.split('\n').slice(0, 3).join(' | ')}`); process.exitCode = 1; }
}
const index = JSON.parse(fs.readFileSync(path.join(root, 'music/samples/index.json'), 'utf8'));
Score.index = index;
const only = process.argv.slice(2);
let bad = 0;
const say = (id, msg) => { console.log(`  ${id}: ${msg}`); bad++; };
for (const id of Object.keys(SONGS).sort()) {
  if (only.length && !only.some(o => id.startsWith(o))) continue;
  const S = SONGS[id];
  let C; building = id; shortBars.length = 0;
  try { C = Score.compiled(id); } catch (e) { say(id, 'does not compile: ' + e.message); continue; }
  const bl = S.barLen || 16, secs = S.sections.map(s => s.bars);
  const parts = [['song', C]];
  if (S.rise) { try { parts.push(['rise', Score.compiled(id, 'rise')]); } catch (e) { say(id, 'rise does not compile: ' + e.message); } }
  for (const [part, CC] of parts) {
    const far = {}, late = {};
    for (const e of CC.ev) {
      if (!index[e.inst]) { say(id, `${part}: no instrument "${e.inst}"`); continue; }
      if (!(e.inst in S.mix)) { S.mix[e.inst] = 0.3; say(id, `no mix level for "${e.inst}" (using 0.3)`); }
      if (!(e.inst in SEAT)) say(id, `no seat for "${e.inst}" in SEAT (core/score.js)`);
      if (e.m != null) {
        const ns = index[e.inst].notes.map(n => n.m).filter(m => m != null);
        if (!ns.length) { say(id, `${part}: "${e.inst}" is unpitched but got a note`); continue; }
        const d = Math.min(...ns.map(m => Math.abs(m - e.m)));
        if (d > 5) (far[e.inst] = far[e.inst] || new Set()).add(e.m);
      } else if (e.k == null && index[e.inst].notes[0].m != null) say(id, `${part}: "${e.inst}" needs a note`);
      if (!isFinite(e.t) || !isFinite(e.len) || !isFinite(e.v)) say(id, `${part}: a bad event ${JSON.stringify({ inst: e.inst, t: e.t, len: e.len, v: e.v })}`);
      if (e.t >= CC.total) (late[e.inst] = late[e.inst] || []).push(e.t);
    }
    for (const i in far) say(id, `${part}: "${i}" notes far from any recording: ${[...far[i]].sort((a, b) => a - b).join(' ')} (range ${Math.min(...index[i].notes.map(n => n.m))}-${Math.max(...index[i].notes.map(n => n.m))})`);
    for (const i in late) say(id, `${part}: "${i}" has ${late[i].length} notes after the end (a line longer than its bars?)`);
  }
  // a line that runs past its own section's end
  let at = 0;
  S.sections.forEach((sec, si) => {
    const a = at * bl, b = (at + sec.bars) * bl; at += sec.bars;
    let evs; try { evs = sec.build(); } catch (e) { return; }
    const over = evs.filter(e => e.t >= b - a || e.t < 0);
    if (over.length) say(id, `section ${si} "${sec.name}": ${over.length} notes outside its ${sec.bars} bars (first: ${over[0].inst} at ${over[0].t})`);
  });
  for (const m of new Set(shortBars)) { console.log('  ' + m); bad++; }
  if (S.p2 && !SONGS[S.p2]) say(id, `p2 "${S.p2}" does not exist`);
  if (S.p2 && SONGS[S.p2] && !SONGS[S.p2].rise) say(id, `its phase 2 "${S.p2}" has no rise`);
  const secsLen = C.total * 60 / S.bpm / 4;
  console.log(`${id.padEnd(16)} ${String(secs.reduce((a, b) => a + b, 0)).padStart(3)} bars ${secsLen.toFixed(0).padStart(4)} s  loop from ${(C.loopAt * 60 / S.bpm / 4).toFixed(0)} s  ${C.ev.length} notes${S.rise ? `  rise ${(Score.compiled(id, 'rise').total * 60 / S.bpm / 4).toFixed(1)} s` : ''}`);
}
console.log(bad ? `${bad} problems` : 'ok');
if (bad) process.exitCode = 1;

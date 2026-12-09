// node tools/ronin/film-cdp.js out.mp4 "do=seal&dur=18&zoom=0.6&every=2"   films tools/ronin/film-game.html in headless Chrome
// over its debugging port (frames=1, no page-size limit), then joins the frames into an MP4 with ffmpeg (30 a second at
// every=2). Needs the game on localhost:8123.
const fs = require('fs'), path = require('path'), os = require('os'), { spawn, execFileSync } = require('child_process');
const [out, q] = process.argv.slice(2), ev = +(new URLSearchParams(q).get('every') || 2);
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rnfilm-')), port = 9333 + Math.floor(Math.random() * 500);
const ch = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', '--remote-debugging-port=' + port, '--window-size=1400,900', '--autoplay-policy=no-user-gesture-required', '--user-data-dir=' + path.join(dir, 'prof'), 'about:blank']);
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  await sleep(2500);
  const t = await (await fetch(`http://127.0.0.1:${port}/json/new?${encodeURIComponent("http://localhost:8123/tools/ronin/film-game.html?frames=1&" + q)}`, { method: 'PUT' })).json();
  const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let n = 0; const wait = {}; ws.onmessage = m => { const d = JSON.parse(m.data); if (wait[d.id]) wait[d.id](d); };
  const E = expr => new Promise(r => { const i = ++n; wait[i] = r; ws.send(JSON.stringify({ id: i, method: 'Runtime.evaluate', params: { expression: expr, returnByValue: true } })); }).then(d => d.result.result.value);
  let title = '';
  for (let k = 0; k < 900; k++) { await sleep(1000); title = await E('document.title'); if (/^(FILMED|ERR)/.test(title)) break; }
  if (!title.startsWith('FILMED')) { console.log('failed:', title); ch.kill(); return; }
  const N = +title.split(' ')[1];
  for (let i = 0; i < N; i++) fs.writeFileSync(path.join(dir, `f${String(i).padStart(5, '0')}.png`), Buffer.from((await E(`__frames[${i}]`)).split(',')[1], 'base64'));
  ws.close(); ch.kill();
  execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-framerate', String(60 / ev), '-i', path.join(dir, 'f%05d.png'), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2', out]);
  console.log(out, N, 'frames', (fs.statSync(out).size / 1e6).toFixed(1), 'MB');
  try { fs.rmSync(dir, { recursive: true, force: true }); } catch (e) {}
})().catch(e => { console.log(e); ch.kill(); });

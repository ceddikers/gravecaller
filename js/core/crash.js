'use strict';
// The crash screen. When something in the game throws, the game stops (so a broken frame can't keep going and
// spoil the save), the last good save is copied aside, and a window says so plainly with three buttons:
// KEEP PLAYING, COPY REPORT (the error and where it happened, for a bug report) and RELOAD.
// Loaded second, so even a file that fails to load is caught. game.js runs every frame through Crash.guard.

const CRASH_LOG_KEY = 'gravecaller_crashes';   // the last five reports, newest first
const CRASH_BACKUP_KEY = 'gravecaller_save_backup';

const Crash = {
  on: false, info: null, copied: 0, resumedAt: -99, repeats: 0, early: [],

  // Runs fn; if it throws, shows the crash screen instead of letting the loop die.
  guard(fn) {
    if (this.on) return;
    try { fn(); } catch (e) { this.show(e); }
  },

  show(err, where) {
    if (this.on) return;
    const now = performance.now() / 1000;
    this.repeats = now - this.resumedAt < 3 ? this.repeats + 1 : 0;   // breaking again straight after KEEP PLAYING
    const e = err instanceof Error ? err : new Error(String(err && err.message || err));
    console.error(e);
    this.info = this.report(e, where);
    this.on = true;
    this.copied = 0;
    if (typeof Input !== 'undefined') Input.mouse.lp = Input.mouse.rp = false;
    try {   // the last frame, to dim behind the window
      const c = document.getElementById('game');
      this.shot = document.createElement('canvas'); this.shot.width = c.width; this.shot.height = c.height;
      this.shot.getContext('2d').drawImage(c, 0, 0);
    } catch (x) { this.shot = null; }
    try {
      const keep = JSON.parse(localStorage.getItem(CRASH_LOG_KEY) || '[]');
      keep.unshift(this.info);
      localStorage.setItem(CRASH_LOG_KEY, JSON.stringify(keep.slice(0, 5)));
      // the save as it was before this went wrong (the game isn't saved again until he plays on)
      if (typeof SAVE_KEY !== 'undefined') { const raw = localStorage.getItem(SAVE_KEY); if (raw) localStorage.setItem(CRASH_BACKUP_KEY, raw); }
    } catch (x) { /* no storage: nothing to keep */ }
    if (typeof Sfx !== 'undefined' && Sfx.away) try { Sfx.away(true); } catch (x) { /* ignore */ }
  },

  report(e, where) {
    const g = typeof G !== 'undefined' ? G : null, safe = f => { try { return f(); } catch (x) { return '?'; } };
    const stack = String(e.stack || '').split('\n').map(l => l.trim()).filter(l => l && l !== String(e))
      .map(l => l.replace(/^at /, '').replace(location.origin, '').replace(/\?v=[\d.]+/, '')).slice(0, 8);
    return {
      version: typeof GAME_VERSION !== 'undefined' ? GAME_VERSION : '?',
      when: new Date().toISOString().slice(0, 19).replace('T', ' '),
      error: (e.name && e.name !== 'Error' ? e.name + ': ' : '') + e.message,
      where: where || (stack[0] || ''),
      stack,
      state: g ? safe(() => [g.state, g.sub, g.gate, g.run && typeof g.run.floor === 'number' ? 'floor ' + (g.run.floor + 1) : '', g.boss ? 'boss ' + (g.boss.name || g.boss.kind || '') : '', g.exam ? 'exam' : '', g.lab ? 'lab' : '']
        .filter(Boolean).join(' · ')) : 'loading',
      browser: navigator.userAgent.replace(/^Mozilla\/5\.0 /, ''),
    };
  },

  text() {
    const i = this.info;
    return ['GRAVECALLER CRASH REPORT', 'Version: ' + i.version, 'When: ' + i.when, 'Error: ' + i.error, 'In: ' + i.state,
      'Code:', ...i.stack.map(l => '  ' + l), 'Browser: ' + i.browser].join('\n');
  },

  copy() {
    const t = this.text(), done = () => { this.copied = performance.now(); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(done, () => this.copyOld(t, done));
    else this.copyOld(t, done);
  },
  copyOld(t, done) {
    const a = document.createElement('textarea');
    a.value = t; a.style.position = 'fixed'; a.style.opacity = '0';
    document.body.appendChild(a); a.select();
    try { document.execCommand('copy'); done(); } catch (x) { /* ignore */ }
    a.remove();
  },

  resume() {
    this.on = false;
    this.resumedAt = performance.now() / 1000;
    if (typeof Input !== 'undefined') { Input.mouse.lp = Input.mouse.rp = false; Input.keys = {}; }
    if (typeof Sfx !== 'undefined' && Sfx.away) try { Sfx.away(false); } catch (x) { /* ignore */ }
  },

  // Drawn over the last frame, in the game's own pixel windows; plain canvas text if even those fail.
  draw() {
    if (typeof UI !== 'undefined' && UI.main) { ctx = UI.main; UI.main = null; }   // (it may have broken halfway through the interface sheet)
    for (let i = 0; i < 40; i++) ctx.restore();
    if (this.shot) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.drawImage(this.shot, 0, 0); }
    try { this.drawPixel(); } catch (e) { this.drawPlain(); }
  },

  drawPixel() {
    ctx.setTransform(view.s, 0, 0, view.s, view.ox, view.oy);
    uiStart();
    box(0, 0, VW, VH, 'rgba(2,3,12,0.72)');
    const w = 760, h = 420, x = (VW - w) / 2, y = (VH - h) / 2, i = this.info, again = this.repeats > 0;
    panel(x, y, w, h, 'SOMETHING BROKE');
    let ly = y + 98;
    ly += txtWrap(again ? 'It broke again straight away. Reloading is the safest choice.' : 'The game hit an error and stopped, so nothing gets worse.', x + w / 2, ly, w - 80, 14, '#dfeaff', 'center', 0, 22) * 22;
    ly += txtWrap('Your save from just before this is kept.', x + w / 2, ly, w - 80, 14, '#8affb8', 'center', 0, 22) * 22 + 12;
    slab(x + 40, ly - 6, w - 80, 104);
    const n = txtWrap(i.error, x + 60, ly + 18, w - 120, 12, '#ff9a8a', 'left', 0, 18);
    txt(i.state || '', x + 60, ly + 18 + Math.min(n, 3) * 18 + 6, 11, '#8a9cc0', 'left', 600, 0);
    txt('VERSION ' + i.version, x + w - 60, ly + 86, 10, '#66748f', 'right', 600, 0);
    ly += 128;
    txt('Copy the report and send it along, so it can be fixed.', x + w / 2, ly, 12, '#a8b8d8', 'center', 600, 0);
    const by = y + h - 72, bw = 210, gap = 20, bx = x + (w - bw * 3 - gap * 2) / 2;
    if (btn(bx, by, bw, 44, 'KEEP PLAYING', { disabled: again })) this.resume();
    if (btn(bx + bw + gap, by, bw, 44, performance.now() - this.copied < 2000 ? 'COPIED' : 'COPY REPORT')) this.copy();
    if (btn(bx + (bw + gap) * 2, by, bw, 44, 'RELOAD')) location.reload();
    uiEnd();
  },

  drawPlain() {
    this.plain = true;
    const c = document.getElementById('game'), g = c.getContext('2d');
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = 'rgba(2,3,12,0.85)'; g.fillRect(0, 0, c.width, c.height);
    g.fillStyle = '#dfeaff'; g.font = '20px monospace'; g.textAlign = 'center';
    const lines = ['SOMETHING BROKE', this.info ? this.info.error : '', 'Click to copy the report. Press R to reload.'];
    lines.forEach((l, k) => g.fillText(l, c.width / 2, c.height / 2 - 30 + k * 32));
  },
};

// Errors outside the frame (a file that failed to load, a timer, a sound callback) land here too.
window.addEventListener('error', ev => {
  if (!ev.error && !ev.message) return;   // (a missing image or sound file: not a crash)
  if (typeof boot === 'undefined' || !Crash.booted) { Crash.early.push(ev.error || ev.message); return; }
  Crash.show(ev.error || ev.message, ev.filename ? ev.filename.replace(location.origin, '') + ':' + ev.lineno : '');
});
window.addEventListener('unhandledrejection', ev => {
  const r = ev.reason;
  if (r && /play\(\)|user didn't interact|NotAllowedError|AbortError/i.test(String(r.message || r))) return;   // (the browser holding back sound: not a crash)
  if (Crash.booted) Crash.show(r);
});
// The plain fallback's own controls (the pixel window uses the game's buttons).
window.addEventListener('mousedown', () => { if (Crash.on && Crash.plain) Crash.copy(); });
window.addEventListener('keydown', ev => { if (Crash.on && ev.key.toLowerCase() === 'r' && !ev.repeat) location.reload(); });

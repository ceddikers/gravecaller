'use strict';
// The options menu, the pause menu, and the frame counter.
//
// The options menu covers the screen: its pages down the left, the page's rows on the right, and a line at the foot
// that says what the row under the mouse (or picked with the keys) does. Every change takes effect at once and is
// saved at once; there is no APPLY. It opens from the title and from the pause menu, and stops the game under it.
// Arrows (or the moving keys), Enter and Escape steer it as well as the mouse, whatever the bindings are.

const Fps = {
  n: 0, t: 0, show: 0,
  tick(rdt) { this.n++; this.t += rdt; if (this.t >= 0.5) { this.show = Math.round(this.n / this.t); this.n = 0; this.t = 0; } },
  draw() { if (G.settings && G.settings.fps) txt(`${this.show} FPS`, 16, 24, 11, this.show >= 55 ? '#8affb8' : this.show >= 30 ? '#ffd75a' : '#ff8a7a', 'left', 700, 1, 'line'); },
};

const OPT_PAGES = [['controls', 'CONTROLS'], ['sound', 'SOUND'], ['display', 'DISPLAY'], ['game', 'GAME'], ['access', 'ACCESSIBILITY'], ['save', 'SAVE']];
const OPTB = { x: 60, y: 30, w: 1160, h: 660, rx: 340, rw: 840, top: 116, foot: 586, rh: 40, crh: 34 };
const ON_OFF = [[true, 'ON'], [false, 'OFF']];
const setting = (k, v) => { G.settings[k] = v; writeSettings(); };
// A row that picks one of a few values for a setting
const pickRow = (label, key, values, help, dflt) => ({ kind: 'choice', label, values, help, get: () => (G.settings[key] === undefined ? dflt : G.settings[key]), set: v => setting(key, v), dflt: () => setting(key, dflt) });

const Options = {
  on: false, page: 'controls', sel: 0, col: 'rows', scroll: 0, msg: null, confirm: null, slot: 0, mx: 0, my: 0,

  open(page) {
    Object.assign(this, { on: true, page: page || this.page || 'controls', col: page ? 'rows' : 'pages', scroll: 0, msg: null, confirm: null, slot: 0, mx: Input.mouse.x, my: Input.mouse.y });   // (a mouse resting where the menu opens isn't a choice)
    this.sel = this.firstRow();
    Bind.listen = null;
    Sfx.play('ui');
  },
  close() { this.on = false; Bind.listen = null; this.confirm = null; slider.drag = null; Sfx.play('ui'); },
  say(text, col = '#ffd75a') { this.msg = { text, t: G.time + 4.5, col }; },

  // ---------------------------------------------------------------- the pages
  rows() { return this[this.page](); },
  controls() {
    const out = [];
    let group = null;
    for (const [id, g, name] of ACTIONS) {
      if (id === 'pair' && typeof pairUnlocked === 'function' && !pairUnlocked()) continue;   // (hidden until Rourke is beaten)
      if (g !== group) { group = g; out.push({ kind: 'head', label: g }); }
      out.push({ kind: 'bind', act: id, label: name.toUpperCase(), help: ACT[id].say });
    }
    out.push({ kind: 'note', label: 'ESCAPE IS ALWAYS PAUSE AND BACK, AND CAN\'T BE CHANGED.' });
    return out;
  },
  sound() {
    const vol = (k, label, help) => ({ kind: 'slider', id: 'vol' + k, label, help, kindOf: k, get: () => G.settings.vol[k], set: v => { G.settings.vol[k] = v; writeSettings(); Sfx.volumes(); }, dflt: () => { G.settings.vol[k] = 100; } });
    return [
      vol('master', 'MASTER', 'Everything together. 100 is as loud as the game has always been.'),
      vol('music', 'MUSIC', 'A theme for the title, home, each gate and each boss fight.'),
      vol('fx', 'EFFECTS', 'Blows, steps, spells and everything else the fight makes.'),
      vol('voice', 'VOICES', 'Every throat: roars, snarls, calls, laughs and screams.'),
      vol('amb', 'AMBIENCE', 'The low drone (only when no music plays), and the water rising in a flooded room.'),
      vol('ui', 'INTERFACE', 'Menu clicks, and the sounds of choosing, learning and levelling up.'),
      { ...pickRow('MUTE WHEN THE GAME ISN\'T IN FRONT', 'muteAway', ON_OFF, 'Silence while you are in another window or tab.', false), after: () => Sfx.volumes() },
      { kind: 'note', label: 'MUSIC PLAYED ON VSCO 2 CE SAMPLES BY VERSILIAN STUDIOS' },
      { kind: 'note', label: 'AND THE FLUID R3 GM SOUNDFONT BY FRANK WEN (CC-BY 3.0)' },
    ];
  },
  display() {
    return [
      pickRow('ART STYLE', 'style', ['A', 'B'].map(k => [k, `${k}.  ${STYLES[k].name.toUpperCase()}`]), 'Changes the look of every character. The title\'s ANIMATION SHOWCASE shows both styles side by side.', 'A'),
      pickRow('DEPTH BLUR', 'blur', ON_OFF, 'Softens what is far up the screen, as a lens would.', true),
      { kind: 'choice', label: 'FULL SCREEN', values: ON_OFF, help: 'Fill the whole screen. Escape also leaves it.', get: () => !!document.fullscreenElement, set: v => fullScreen(v), dflt: () => {} },
      pickRow('DAMAGE NUMBERS', 'numbers', [['all', 'ALL'], ['mine', 'MINE ONLY'], ['off', 'OFF']], 'Mine only hides what your shadows do. Off hides every number of damage. Heals and pickups still show.', 'all'),
      pickRow('FRAME COUNTER', 'fps', ON_OFF, 'How many pictures a second the game draws, in the top corner.', false),
    ];
  },
  game() {
    return [
      pickRow('CUTSCENES', 'scenes', [['short', 'SPED UP ON REPEAT'], ['full', 'ALWAYS FULL']], 'Once you have watched a boss arrive or change, a quicker version can play next time, or the whole scene every time.', 'short'),
      pickRow('TEXT SPEED', 'textSpeed', [['slow', 'SLOW'], ['normal', 'NORMAL'], ['fast', 'FAST'], ['now', 'AT ONCE']], 'How fast what people at home say is written out: 26, 46 or 80 letters a second, or the whole line at once.', 'normal'),
      pickRow('CONTROLS WINDOW', 'keysWindow', [['open', 'OPEN'], ['folded', 'FOLDED'], ['hidden', 'HIDDEN']], `The list of keys in the corner of a gate's first room. ${Bind.label('keys')} or a click folds it.`, 'open'),
      pickRow('TUTORIAL', 'tutor', [['on', 'ON'], ['off', 'OFF'], ['again', 'SHOW ALL AGAIN']], 'A short tip the first time you meet something, in a gate or at home. SHOW ALL AGAIN brings back the ones you have seen.', 'on'),
      pickRow('KEY TIPS', 'tips', ON_OFF, 'What a key on the action bar does, when the mouse rests on it.', true),
      pickRow('HOLD TO KEEP ATTACKING', 'holdChain', ON_OFF, `Hold ${Bind.label('light')} to keep swinging light attacks. Off: one press, one swing.`, true),
      pickRow('SPRINT OUT OF FIGHTS', 'sprint', ON_OFF, 'With nothing hostile near, he breaks into a sprint after a moment of running.', true),
    ];
  },
  // (plan 21: what helps you see, hear and play, together; ui/access.js)
  access() {
    return [
      pickRow('TEXT SIZE', 'textSize', [['normal', 'NORMAL'], ['large', 'LARGE']], 'Large makes tips, notes and the words under the mouse a quarter bigger.', 'normal'),
      pickRow('WARNING COLOURS', 'warnColours', [['usual', 'RED AND BLUE'], ['second', 'AMBER AND STRIPES']], 'The second pair is for colour-blind players: warnings on the floor turn amber, and what can be countered flashes in blue stripes.', 'usual'),
      pickRow('IMPACT FLASHES', 'flashes', [['full', 'FULL'], ['soft', 'SOFT']], 'Soft dims the dark and white frames on the biggest hits, and the glow round the edge of the screen.', 'full'),
      { kind: 'slider', id: 'shake', label: 'SCREEN SHAKE', help: 'How hard the screen shakes when blows land. 0 is none at all.', get: () => G.settings.shake ?? 100, set: v => setting('shake', v), dflt: () => { G.settings.shake = 100; } },
      pickRow('HOLDS', 'holds', [['hold', 'HOLD'], ['toggle', 'PRESS TO START AND STOP']], `For raising a soul, re-forming a shadow, taking something and Arise: hold ${Bind.label('command')}, or press it once to start and again to stop.`, 'hold'),
      pickRow('ASSIST: DAMAGE TAKEN', 'assistDmg', [[100, '100%'], [75, '75%'], [50, '50%']], 'Less damage reaches you. Fights pay the same, and their grade shows ASSIST.', 100),
      pickRow('ASSIST: WIDER WINDOWS', 'assistWin', [['off', 'OFF'], ['on', 'ON']], `A perfect dodge and a counter can start ${Math.round((ASSIST.win - 1) * 100)}% later. Fights pay the same, and their grade shows ASSIST.`, 'off'),
    ];
  },
  save() {
    const inRun = G.state === 'run';
    return [
      { kind: 'button', label: 'COPY SAVE CODE', help: 'Copies your whole save as a line of text. Paste it anywhere safe.', act: () => copySave() },
      { kind: 'button', label: 'SAVE AS A FILE', help: 'Downloads the same code as a small text file.', act: () => downloadSave() },
      { kind: 'button', label: 'LOAD FROM A FILE', help: inRun ? 'Leave the gate first.' : 'Pick a save file. You see what it holds before anything is replaced.', act: () => pickSaveFile(), off: inRun },
      { kind: 'note', label: inRun ? 'TO LOAD A SAVE, LEAVE THE GATE FIRST' : 'OR PRESS CTRL+V ON THIS PAGE TO PASTE A CODE' },
      { kind: 'button', label: 'RESET SAVE', help: inRun ? 'Leave the gate first.' : 'Erases everything and starts again from level 1. You are asked to type ERASE first.', act: () => this.askReset(), off: inRun, red: true },
      { kind: 'note', label: `VERSION ${GAME_VERSION}  -  ${BUILD_NAME.toUpperCase()}` },
      { kind: 'note', label: 'PROGRESS SAVES IN THIS BROWSER BY ITSELF. CLEARING ITS DATA ERASES IT, SO KEEP A CODE' },
    ];
  },
  pick: r => r.kind !== 'head' && r.kind !== 'note',
  firstRow() { return Math.max(0, this.rows().findIndex(this.pick)); },

  defaults() {
    if (this.page === 'controls') { this.confirm = { title: 'RESET ALL KEYS?', lines: ['Every action goes back to its first keys.'], yes: 'RESET ALL', sel: 0, then: () => { Bind.reset(); this.say('Every key is back where it started.', '#8affb8'); } }; return; }
    for (const r of this.rows()) if (r.dflt) r.dflt();
    writeSettings(); Sfx.volumes();
    this.say('This page is back to its defaults.', '#8affb8');
  },
  askReset() {
    this.confirm = { title: 'ERASE YOUR SAVE?', typing: '', sel: 0, yes: 'ERASE IT', no: 'KEEP IT', wait: () => this.confirm && this.confirm.typing === 'ERASE',
      lines: () => [['Everything is lost: levels, shadows, gear and every clear.', '#ff8a90'], 'Copy your save code first if you might want it back.', `TYPE ERASE TO CONFIRM:  ${this.confirm.typing}${Math.floor(G.time * 2) % 2 ? '_' : ' '}`],
      then: () => { G.save = newSave(); G.noSave = false; writeSave(); this.close(); Pause.close(); Title.enter(); G.toast = { text: 'YOUR SAVE WAS ERASED', t: 4 }; } };
  },
  // A code or file was given to load: check it, then ask
  offer(text) {
    if (G.state === 'run') { Sfx.play('deny'); this.say('Leave the gate before you load a save.', '#ff8a90'); return; }
    const r = fromSaveCode(text);
    if (r.why) { Sfx.play('deny'); this.say(r.why, '#ff8a90'); return; }
    const n = r.save, o = G.save, about = s => `level ${s.level} ${rankOf(s)}-rank hunter, ${s.shadows.length} ${s.shadows.length === 1 ? 'shadow' : 'shadows'}, ${s.clears || 0} ${s.clears === 1 ? 'clear' : 'clears'}`;
    Sfx.play('gift');
    this.confirm = { title: 'LOAD THIS SAVE?', sel: 0, yes: 'LOAD IT', no: 'KEEP MINE', lines: [`It holds a ${about(n)}.`, `Yours is a ${about(o)}.`, ['Yours is replaced. Copy its code first if you want to keep it.', '#ffd75a']],
      then: () => { G.save = n; G.noSave = false; writeSave(); this.close(); Pause.close(); Title.enter(); G.toast = { text: `SAVE LOADED: LEVEL ${n.level} ${rankOf(n)}-RANK`, t: 4 }; } };
  },

  // ---------------------------------------------------------------- keys
  update() {
    const rows = this.rows();
    if (Bind.listen) return;                 // (the next key goes to the slot: core/util.js)
    if (this.confirm) {
      const c = this.confirm;
      if (c.typing !== undefined) {
        if (Input.typed) c.typing = (c.typing + Input.typed.toUpperCase().replace(/[^A-Z]/g, '')).slice(-5);
        if (Bind.menu('erase')) c.typing = c.typing.slice(0, -1);
        c.sel = c.wait() ? 1 : 0;   // (typed: Enter answers it)
      }
      return;                                // (its answers are read where it is drawn)
    }
    const m = Input.mouse;
    if (m.wheel && this.page === 'controls') this.scroll = clamp(this.scroll + Math.sign(m.wheel) * OPTB.crh * 2, 0, this.maxScroll());
    if (Bind.menu('back')) { Bind.eatMenu('back'); this.close(); return; }
    const vert = Bind.menu('up') ? -1 : Bind.menu('down') ? 1 : 0, side = Bind.menu('left') ? -1 : Bind.menu('right') ? 1 : 0;
    if (this.col === 'pages') {
      const at = OPT_PAGES.findIndex(p => p[0] === this.page);
      if (vert) { this.page = OPT_PAGES[(at + vert + OPT_PAGES.length) % OPT_PAGES.length][0]; this.sel = this.firstRow(); this.scroll = 0; Sfx.play('ui'); }
      if (side > 0 || Bind.menu('ok')) { this.col = 'rows'; this.sel = this.firstRow(); this.slot = 0; Sfx.play('ui'); }
      return;
    }
    if (vert) {
      let i = this.sel;
      do i += vert; while (i >= 0 && i < rows.length && !this.pick(rows[i]));
      if (i >= 0 && i < rows.length) { this.sel = i; Sfx.play('ui'); this.show(i); }
    }
    const r = rows[this.sel];
    if (!r) return;
    if (side) {
      if (r.kind === 'bind') { if (side < 0 && this.slot === 0) this.col = 'pages'; else this.slot = side > 0 ? 1 : 0; Sfx.play('ui'); }
      else if (r.kind === 'slider') { const v = clamp(r.get() + side * 5, 0, 100); if (v !== r.get()) { r.set(v); Sfx.sample(r.kindOf || 'fx'); } }
      else if (r.kind === 'choice') this.step(r, side);
      else if (side < 0) { this.col = 'pages'; Sfx.play('ui'); }
    }
    if (Bind.menu('ok')) {
      if (r.kind === 'bind') Bind.listen = { act: r.act, slot: this.slot };
      else if (r.kind === 'choice') this.step(r, 1);
      else if (r.kind === 'button' && !r.off) { Sfx.play('ui'); r.act(); }
    }
  },
  step(r, d) {
    const at = Math.max(0, r.values.findIndex(v => v[0] === r.get()));
    r.set(r.values[(at + d + r.values.length) % r.values.length][0]);
    if (r.after) r.after();
    Sfx.play('ui');
  },
  // keeps a row picked with the keys in sight
  show(i) {
    if (this.page !== 'controls') return;
    const y = i * OPTB.crh, room = OPTB.foot - OPTB.top - OPTB.crh;
    if (y - this.scroll < 0) this.scroll = y;
    if (y - this.scroll > room) this.scroll = y - room;
    this.scroll = clamp(this.scroll, 0, this.maxScroll());
  },
  maxScroll() { return Math.max(0, this.rows().length * OPTB.crh - (OPTB.foot - OPTB.top)); },

  // ---------------------------------------------------------------- drawing (and the mouse)
  draw() {
    const m = Input.mouse, moved = m.x !== this.mx || m.y !== this.my;
    this.mx = m.x; this.my = m.y;
    box(0, 0, VW, VH, 'rgba(2,3,12,0.78)');
    panel(OPTB.x, OPTB.y, OPTB.w, OPTB.h, 'OPTIONS');
    const busy = !!(Bind.listen || this.confirm);
    const mouse = busy ? { lp: m.lp, rp: m.rp } : null;
    if (busy) { m.lp = m.rp = false; }   // (nothing under a question or a waiting key takes a click)

    // the pages
    OPT_PAGES.forEach(([id, label], i) => {
      const y = OPTB.top + i * 54;
      if (btn(96, y, 210, 44, label, { size: 13, active: this.page === id, gap: 3 }) && this.page !== id) { this.page = id; this.sel = this.firstRow(); this.scroll = 0; this.col = 'rows'; }
      if (this.col === 'pages' && this.page === id) diamond(88, y + 22, 3, '#ffd75a');
    });
    if (btn(96, OPTB.foot + 32, 210, 44, 'BACK', { size: 13 })) { this.close(); return; }
    if (this.page !== 'save' && btn(OPTB.rx + OPTB.rw - 190, OPTB.foot + 32, 190, 34, this.page === 'controls' ? 'RESET ALL' : 'DEFAULTS', { size: 11 })) this.defaults();

    // the rows
    const rows = this.rows(), ctl = this.page === 'controls', rh = ctl ? OPTB.crh : OPTB.rh;
    if (ctl) this.scroll = clamp(this.scroll, 0, this.maxScroll());
    let help = null;
    rows.forEach((r, i) => {
      const y = OPTB.top + i * rh - (ctl ? this.scroll : 0);
      if (y < OPTB.top - 2 || y + rh > OPTB.foot + 2) return;
      const over = !busy && hit(OPTB.rx, y, OPTB.rw, rh - 2), sel = this.col === 'rows' && this.sel === i;
      if (over && moved && this.pick(r)) { this.sel = i; this.col = 'rows'; }
      if (r.kind === 'head') { txt(r.label, OPTB.rx + 12, y + rh - 10, 11, '#7fa8d8', 'left', 800, 4); box(OPTB.rx + 12 + txtWidth(r.label, 11, 4) + 12, y + rh - 15, OPTB.rw - txtWidth(r.label, 11, 4) - 40, 2, '#1d3c88'); return; }
      if (r.kind === 'note') { txt(r.label, OPTB.rx + 20, y + rh / 2 + 5, 10, 'rgba(180,205,255,0.7)', 'left', 600, 2); return; }
      if (sel || over) rowPlate(OPTB.rx, y, OPTB.rw, rh - 4, sel ? 'violet' : 'blue');
      if (sel || over) help = r;
      const ly = y + rh / 2 + 3;
      if (r.kind !== 'button') txt(r.label, OPTB.rx + 20, ly, 12, sel ? '#ffffff' : '#cfe2ff', 'left', 700, 2);
      const wx = OPTB.rx + 420, ww = 330;
      if (r.kind === 'bind') this.bindRow(r, i, wx, y + 2, rh - 8, sel);
      else if (r.kind === 'slider') {
        const v = slider(wx + 10, y + rh / 2 - 4, ww - 70, r.get(), { id: r.id, sel });
        if (v !== null) r.set(v);
        if (slider.let === r.id) { slider.let = null; Sfx.sample(r.kindOf || 'fx'); }
        if (r.note) txt(r.note, OPTB.rx + 36 + txtWidth(r.label, 12, 2), ly, 10, '#8a9cc0', 'left', 700, 2);
      } else if (r.kind === 'choice') {
        const v = r.values.find(q => q[0] === r.get()) || r.values[0], d = choice(wx, y + 3, ww, rh - 10, v[1], { sel });
        if (d) this.step(r, d);
      } else if (r.kind === 'button') {
        if (btn(OPTB.rx + 20, y + 2, 300, rh - 8, r.label, { size: 11, gap: 2, active: sel, disabled: r.off })) r.act();
      }
    });
    // the list scrolls: a bar beside it
    if (ctl && this.maxScroll() > 0) {
      const H = OPTB.foot - OPTB.top, k = H / (H + this.maxScroll()), y = OPTB.top + (this.scroll / this.maxScroll()) * H * (1 - k);
      box(OPTB.rx + OPTB.rw + 8, OPTB.top, 4, H, '#0c1430'); box(OPTB.rx + OPTB.rw + 8, y, 4, H * k, '#4f94e8');
    }

    // the line at the foot
    const fy = OPTB.foot + 30, fw = OPTB.rw - 210;
    slab(OPTB.rx, fy - 4, fw, 50);
    let line = help ? help.help : this.col === 'pages' ? 'Arrows or the mouse to choose a page. Enter or right to go into it. Escape to close.' : '', col = '#d7e8ff';
    if (help && help.kind === 'bind') line = `${help.help}  Click a key to change it, right-click to clear it.`;
    if (Bind.listen) { line = `Press the key or mouse button for ${ACT[Bind.listen.act].name}. Escape to cancel.`; col = '#ffe08a'; }
    else if (this.msg && this.msg.t > G.time) { line = this.msg.text; col = this.msg.col; }
    txtWrap(line || '', OPTB.rx + 14, fy + (txtWidth(line || '', 12) > fw - 28 ? 15 : 25), fw - 28, 12, col, 'left', 0, 17);

    if (busy) Object.assign(m, mouse);
    if (this.confirm) {
      const c = this.confirm, a = drawConfirm(c, typeof c.lines === 'function' ? c.lines() : c.lines);
      if (a === 'no') { this.confirm = null; Sfx.play('unlearn'); }
      else if (a === 'yes') { this.confirm = null; c.then(); }
    }
  },

  // One action's two keys
  bindRow(r, row, x, y, h, sel) {
    const m = Input.mouse, sl = Bind.slots(r.act), lit = G.time - (Bind.flash[r.act] ?? -9) < 0.7;
    for (let i = 0; i < 2; i++) {
      const cx = x + i * 165, w = 150, on = hit(cx, y, w, h), L = Bind.listen;
      const listening = L && L.act === r.act && L.slot === i;
      const look = listening ? 'listen' : lit && Math.floor(G.time * 8) % 2 ? 'flash' : on || (sel && this.slot === i) ? 'hover' : sl[i] ? 'normal' : 'empty';
      keyCap(cx, y, w, h, listening ? (Math.floor(G.time * 3) % 2 ? 'PRESS A KEY' : '') : Bind.name(sl[i]), look);
      if (!on || Bind.listen || this.confirm) continue;
      if (m.lp) { m.lp = false; this.sel = row; this.col = 'rows'; this.slot = i; Sfx.play('ui'); Bind.listen = { act: r.act, slot: i }; }
      else if (m.rp) { m.rp = false; const why = Bind.clear(r.act, i); if (why) { Sfx.play('deny'); this.say(why); } else Sfx.play('unlearn'); }
    }
  },
};

// Full screen is the browser's to give: asked for here, after a click or a key
function fullScreen(on) {
  try {
    if (on && !document.fullscreenElement) document.documentElement.requestFullscreen().catch(() => Options.say('The browser would not go full screen.', '#ff8a90'));
    else if (!on && document.fullscreenElement) document.exitFullscreen();
  } catch (e) { Options.say('The browser would not go full screen.', '#ff8a90'); }
}

// ---------------------------------------------------------------- the save as a code or a file (data/data.js)

function copySave() {
  const code = saveCode(G.save);
  const done = () => { Sfx.play('learn'); Options.say(`Copied: ${Math.ceil(code.length / 1024)} KB of code. Paste it somewhere safe.`, '#8affb8'); };
  try { navigator.clipboard.writeText(code).then(done, () => Options.say('The browser would not copy it. Use SAVE AS A FILE instead.', '#ff8a90')); }
  catch (e) { Options.say('The browser would not copy it. Use SAVE AS A FILE instead.', '#ff8a90'); }
}
function downloadSave() {
  const s = G.save, a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([saveCode(s)], { type: 'text/plain' }));
  a.download = `gravecaller-save-level-${s.level}.txt`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  Sfx.play('learn');
  Options.say(`Saved as ${a.download}, wherever your browser keeps downloads.`, '#8affb8');
}
function pickSaveFile() {
  const f = document.createElement('input');
  f.type = 'file'; f.accept = '.txt,.json,text/plain,application/json';
  f.onchange = () => { const file = f.files && f.files[0]; if (!file) return; if (file.size > 4e6) { Options.say('That file is far too big to be a save.', '#ff8a90'); return; } file.text().then(t => Options.offer(t), () => Options.say('That file could not be read.', '#ff8a90')); };
  f.click();
}
window.addEventListener('paste', e => {
  if (!Options.on || Options.page !== 'save' || Options.confirm) return;
  e.preventDefault();
  Options.offer((e.clipboardData && e.clipboardData.getData('text')) || '');
});

// ---------------------------------------------------------------- the pause menu

// Escape, in a gate or at the hub. The game is stopped under it.
const Pause = {
  on: false, from: false, sel: 0, confirm: null,
  open() { Object.assign(this, { on: true, from: false, sel: 0, confirm: null, mx: Input.mouse.x, my: Input.mouse.y }); if (G.state === 'run') G.sub = 'pause'; Sfx.play('ui'); },
  close() { this.on = false; this.confirm = null; if (G.state === 'run' && G.sub === 'pause') G.sub = 'play'; },
  items() {
    const E = G.exam && EXAMS[G.exam.id];
    if (G.yard) return [['resume', 'RESUME'], ['slate', 'THE SLATE'], ['options', 'OPTIONS'], ['status', 'STATUS'], ['leave', 'LEAVE THE RING']];
    if (G.watch) return [['resume', 'RESUME'], ['options', 'OPTIONS'], ['leave', 'BACK TO THE BESTIARY']];
    const out = G.state === 'hub' ? ['menu', 'MAIN MENU'] : G.again ? ['leave', 'LEAVE THE FIGHT'] : G.trial ? ['leave', 'LEAVE TRIAL'] : E ? ['leave', E.leave || (E.boss ? 'LEAVE THE FIELD' : 'LEAVE THE EXAM')] : ['leave', isRed() ? 'LEAVE THE RED GATE' : 'LEAVE THE GATE'];
    return [['resume', 'RESUME'], ['options', 'OPTIONS'], ['status', 'STATUS'], out];
  },
  act(id) {
    if (id === 'resume') this.close();
    else if (id === 'options') Options.open();
    else if (id === 'status') {
      if (G.state === 'hub') { this.close(); Hub.open('status'); }
      else { this.on = false; this.from = true; G.sub = 'status'; }
    } else if (id === 'menu') { this.close(); Hub.leave(); Title.enter(); }
    else if (id === 'slate') { this.close(); Slate.open(); }
    else if (id === 'leave') {
      if (G.yard) { this.close(); Yard.leave(); return; }
      if (G.watch) { this.close(); endWatch(); return; }
      if (G.again) { this.close(); Again.leave(); return; }
      if (G.trial) { this.close(); endTrial(); return; }
      if (G.exam) { this.close(); endExam(); return; }
      const red = isRed(), kept = Run.on() && (G.run.mems.length || G.run.deals.length);
      this.confirm = { title: red ? 'LEAVE THE RED GATE?' : 'LEAVE THE GATE?', sel: 0, yes: 'LEAVE', no: 'STAY',
        lines: red ? [['WHAT YOU GATHERED HERE IS LOST.', '#ff8a90'], 'XP and shadows are kept.'] : ['The run ends here. XP, shadows and Grave Salt are kept.', ...(kept ? [["This run's memories and boons end with it.", '#9fd0ff']] : [])],
        then: () => { this.close(); Hub.enter('status'); } };
    }
  },
  update() {
    if (this.confirm) return;
    const n = this.items().length;
    if (Bind.menu('back')) { Bind.eatMenu('back'); this.close(); return; }
    if (Bind.menu('up')) { this.sel = (this.sel + n - 1) % n; Sfx.play('ui'); }
    if (Bind.menu('down')) { this.sel = (this.sel + 1) % n; Sfx.play('ui'); }
    if (Bind.pressed('status')) { Bind.eat('status'); this.act('status'); return; }
    if (Bind.menu('ok')) { Sfx.play('ui'); this.act(this.items()[this.sel][0]); }
  },
  draw() {
    const items = this.items(), w = 420, h = 150 + items.length * 60, x = VW / 2 - w / 2, y = VH / 2 - h / 2 - 10, m = Input.mouse;
    box(0, 0, VW, VH, 'rgba(2,3,12,0.6)');
    panel(x, y, w, h, 'PAUSED');
    const busy = !!this.confirm, keep = { lp: m.lp, rp: m.rp };
    if (busy) m.lp = m.rp = false;
    items.forEach(([id, label], i) => {
      const by = y + 86 + i * 60;
      if (!busy && hit(x + 60, by, w - 120, 46) && (m.x !== this.mx || m.y !== this.my)) this.sel = i;
      if (btn(x + 60, by, w - 120, 46, label, { size: label.length > 16 ? 12 : 14, active: this.sel === i, gap: 3 })) this.act(id);
    });
    this.mx = m.x; this.my = m.y;
    txt(`ESC  RESUME     ${Bind.label('status')}  SYSTEM`, VW / 2, y + h - 22, 10, 'rgba(180,205,255,0.7)', 'center', 600, 2);
    if (busy) {
      Object.assign(m, keep);
      const a = drawConfirm(this.confirm);
      if (a === 'no') { this.confirm = null; Sfx.play('unlearn'); }
      else if (a === 'yes') { const c = this.confirm; this.confirm = null; c.then(); }
    }
  },
};

'use strict';
// Talking to someone at home (docs/plan/09, section 5.5): two to four short lines in a pixel text box over the speaker,
// with their name. The text types out with a soft blip in their own pitch, and the interact key (or a click, or
// Enter) shows the rest of a line, then the next. Escape stops. What they say is picked by data/talk.js.

const Talk = {
  on: null,   // { who, P, lines, i, n: letters shown, beat }

  start(P) {
    this.on = { who: P.id, P, lines: Talky.pick(P.id), i: 0, n: 0, beat: 0 };
    P.talking = true;
    Sfx.play('ui', 0.5);
  },
  end() { if (this.on) this.on.P.talking = false; this.on = null; },

  update(rdt) {
    const T = this.on;
    if (!T) return;
    const line = T.lines[T.i], m = Input.mouse;
    const was = Math.floor(T.n);
    T.n = Math.min(line.length, T.n + rdt * ({ slow: 26, fast: 80, now: 1e4 }[G.settings.textSpeed] || 46));
    // a blip for every few letters, never on a space
    if (Math.floor(T.n / 3) > T.beat && T.n < line.length) { T.beat = Math.floor(T.n / 3); if (/[A-Za-z0-9]/.test(line[was] || '')) Sfx.play('blip', TALK_PITCH[T.who] * (0.95 + Math.random() * 0.1)); }
    if (Bind.menu('back')) { Bind.eatMenu('back'); this.end(); return; }
    if (Bind.pressed('command') || Bind.menu('ok', true) || m.lp) {
      Bind.eat('command'); m.lp = false;
      if (T.n < line.length) T.n = line.length;
      else if (++T.i >= T.lines.length) this.end();
      else { T.n = 0; T.beat = 0; }
    }
  },

  draw() {
    const T = this.on;
    if (!T) return;
    const P = T.P, line = T.lines[T.i], w = 470, name = PEOPLE[T.who].name.toUpperCase();
    // over the speaker's head, kept on the screen
    const sx = VW / 2 + (scrX(P.x, P.y) - Cam.x) * Cam.zoom, sy = VH / 2 + (scrY(P.x, P.y, 96) - Cam.y) * Cam.zoom;
    const n = Math.max(1, Math.ceil(txtWidth(line, 14) / (w - 40))), h = 46 + n * 20;
    const x = clamp(sx - w / 2, 16, VW - w - 16), y = clamp(sy - h - 10, 16, VH - h - 16);
    panel(x, y, w, h);
    txt(name, x + 18, y + 24, 12, '#ffd27a', 'left', 700, 2);
    txtWrap(line.slice(0, Math.floor(T.n)), x + 20, y + 46, w - 40, 14, '#e8eefc', 'left', 0, 20);
    if (T.n >= line.length && Math.floor(G.time * 2.5) % 2) txt(T.i < T.lines.length - 1 ? `[${Bind.label('command')}]` : `[${Bind.label('command')}] DONE`, x + w - 16, y + h - 10, 10, '#8fb4e8', 'right', 700, 1);
    // a small notch down toward them
    if (sy - 10 > y + h) for (let i = 0; i < 6; i++) box(clamp(sx, x + 20, x + w - 20) - (6 - i), y + h + i, (6 - i) * 2, 1, '#1a2240');
  },
};

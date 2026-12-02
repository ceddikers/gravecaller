'use strict';
// How a dungeon floor (world/floor.js) is painted. Each place is a kennel room of its own (bakeKennel), with doorways
// cut through its walls and ledges where passages come in. The passages are painted here: flagstones, a low wall
// along a far side, ledges down the others, and a lip falling away on a near side. Only what is near the camera is drawn.

const PASS = { wall: 70, step: 12, cornice: 8, lip: 46, side: 70 };   // a passage's walls, in ground units of height (or width)

const FloorArt = {
  build(r) {
    const near = ROOM_ART.kennel, deep = ROOM_ART.deep;
    r.art = deep;
    r.arena = { torches: [] };
    r.props = [];
    r.shafts = [];
    const n = r.places.length;
    // the rooms nearest the way in are the upper kennels, warm; the rest are the lower ones
    for (const q of r.places) {
      const A = q.hops <= 1 ? near : deep, gaps = { n: [], s: [], w: [], e: [] }, h = Dungeon.DOOR / 2;
      for (const w of r.ways) for (const i of [0, 1]) {
        if ((i ? w.b : w.a) !== q.i) continue;
        const [x, y] = w.doors[i];
        if (y === q.y) gaps.n.push([x - q.x - h, x - q.x + h]);
        else if (y === q.y + q.H) gaps.s.push([x - q.x - h, x - q.x + h]);
        else if (x === q.x) gaps.w.push([y - q.y - h, y - q.y + h]);
        else gaps.e.push([y - q.y - h, y - q.y + h]);
      }
      const inGap = (l, v, m) => l.some(([a, b]) => v > a - m && v < b + m);
      const local = q.lay.blocks;
      // its lights: lamps on the back wall's pillars, fire bowls down its sides, and its own fires
      const torches = kennelPillars(q.W).filter(x => x > 40 && x < q.W - 40 && !inGap(gaps.n, x, 60)).map(x => ({ x, y: -KB.ledgeD + 2, z: KB.ledgeH + 92 }));
      for (const y of kennelSpots(q.H, [0.33, 0.67])) for (const [x, s] of [[-40, gaps.w], [q.W + 40, gaps.e]]) if (!inGap(s, y, 90)) torches.push({ x, y, z: KB.ledgeH + 42, base: KB.ledgeH, stand: true, r: 540 });
      for (const b of local) if (b.k === 'camp') torches.push({ x: b.x, y: b.y, z: 14, base: 0, stand: true, camp: true, r: 700 });
      for (const b of local) if (b.k === 'fire') torches.push({ x: b.x, y: b.y, z: 42, base: 0, stand: true, r: 430 });
      const room = { i: q.i + 1, W: q.W, H: q.H, def: { ...q.lay, layout: q.layout }, blocks: local, arena: { torches }, gaps };
      const set = bakeKennel(room, A);
      for (const t of torches) if (!t.stand) bracket(set.K, t.x, t.y, t.z);
      // where it goes: whole art pixels, so its pixels sit on the same grid as everything else
      const ax = Math.round(q.x * ART_S), ay = Math.round(q.y * TILT * ART_S);
      q.pic = { K: set.K, ax, ay, x0: (set.K.ox + ax) / ART_S, y0: (set.K.oy + ay) / ART_S, x1: (set.K.ox + ax + set.K.w) / ART_S, y1: (set.K.oy + ay + set.K.h) / ART_S };
      const base = r.arena.torches.length;
      for (const t of torches) r.arena.torches.push({ ...t, x: t.x + q.x, y: t.y + q.y, col: A.light, flame: A.flame });
      for (const pr of set.props) r.props.push({ ...pr, x: pr.x + q.x, y: pr.y + q.y, fire: pr.fire === undefined ? undefined : pr.fire + base });
      for (let i = 0; i < 2; i++) r.shafts.push({ x: q.x + q.W * (0.25 + i * 0.5), y: q.y + q.H * (0.4 + 0.2 * i), w: 60 + i * 40, i: q.i * 2 + i });
    }
    for (const w of r.ways) w.pic = this.passage(w, r.places[w.a].hops <= 1 && r.places[w.b].hops <= 1 ? near : deep, r.ways.length + w.k * 7);
    r.set = { K: null, props: [] };
  },

  // One passage, painted where it lies on the floor.
  passage(w, A, seed) {
    const S = ART_S, X = v => Math.round(v * S), F = w.floor;
    const x0 = Math.min(...F.map(f => f.x)) - PASS.side - 10, x1 = Math.max(...F.map(f => f.x + f.w)) + PASS.side + 10;
    const y0 = Math.min(...F.map(f => f.y)) * TILT - PASS.wall - PASS.step - PASS.cornice - 10, y1 = Math.max(...F.map(f => f.y + f.h)) * TILT + PASS.lip + 10;
    const K = bakeCanvas(x0, y0, x1, y1), FR = floorRamps(A.floor)[0], WR = packRamp(A.wall), Wd = K.w, Hd = K.h;
    // which pixels are its floor
    const mask = new Uint8Array(Wd * Hd);
    for (const f of F) {
      const a = X(f.x) - K.ox, b = X(f.x + f.w) - K.ox, c = X(f.y * TILT) - K.oy, d = X((f.y + f.h) * TILT) - K.oy;
      for (let y = Math.max(0, c); y < Math.min(Hd, d); y++) mask.fill(1, y * Wd + Math.max(0, a), y * Wd + Math.min(Wd, b));
    }
    // how far each pixel is from the floor: below it (a wall above the floor), above it (the lip) and beside it
    const below = new Int16Array(Wd * Hd).fill(999), above = new Int16Array(Wd * Hd).fill(999), beside = new Int16Array(Wd * Hd).fill(999);
    for (let x = 0; x < Wd; x++) {
      for (let y = Hd - 1, d = 999; y >= 0; y--) { const i = y * Wd + x; d = mask[i] ? 0 : Math.min(999, d + 1); below[i] = d; }
      for (let y = 0, d = 999; y < Hd; y++) { const i = y * Wd + x; d = mask[i] ? 0 : Math.min(999, d + 1); above[i] = d; }
    }
    for (let y = 0; y < Hd; y++) {
      for (let x = 0, d = 999; x < Wd; x++) { const i = y * Wd + x; d = mask[i] ? 0 : Math.min(999, d + 1); beside[i] = d; }
      for (let x = Wd - 1, d = 999; x >= 0; x--) { const i = y * Wd + x; d = mask[i] ? 0 : Math.min(999, d + 1); beside[i] = Math.min(beside[i], d); }
    }
    const step = X(PASS.step), wall = step + X(PASS.wall), top = wall + X(PASS.cornice), lip = X(PASS.lip), side = X(PASS.side);
    for (let py = 0; py < Hd; py++) for (let px = 0; px < Wd; px++) {
      const i = py * Wd + px, x = px + K.ox, y = py + K.oy;
      let col = 0;
      if (mask[i]) {
        const f = flagstone(x, y, seed), gx = (x + 0.5) / S, gy = (y + 0.5) / S / TILT, here = F.find(q => gx >= q.x && gx <= q.x + q.w && gy >= q.y && gy <= q.y + q.h) || F[0], tall = here.h > here.w;
        let v = f.v;
        // worn down the middle, shaded along its walls, and darker away from the rooms at either end
        const across = tall ? Math.abs(gx - here.x - here.w / 2) : Math.abs(gy - here.y - here.h / 2), edge = tall ? Math.min(gx - here.x, here.x + here.w - gx) : gy - here.y;
        if (across < 34 && !f.joint) v += 0.1 * (1 - across / 34);
        if (edge < 30) v *= 0.55 + 0.45 * edge / 30;
        const door = Math.min(...w.doors.map(([dx, dy]) => Math.hypot(gx - dx, gy - dy)));
        v *= 0.9 - 0.3 * clamp((door - 120) / 380, 0, 1);
        col = toneAt(FR, v, px, py);
      } else if (below[i] <= top) {
        // a low wall behind the floor, with a step at its foot and a cornice along its top
        const z = below[i] - 1;
        if (z < step) col = toneAt(WR, z === step - 1 ? 0.75 : modp(x, 24) === 0 ? 0.08 : 0.32, px, py, 0.3);
        else if (z < wall) { let v = coursed(x, z - step, seed + 60); if (z < step + 8) v *= 0.6 + (z - step) / 20; col = toneAt(WR, v, px, py); }
        else col = toneAt(WR, z === top - 1 ? 1 : z === wall ? 0.1 : 0.55 + (modp(x, 12) < 6 ? 0.1 : -0.1), px, py, 0.3);
      } else if (above[i] <= lip) {
        // the near edge, falling away into the dark
        const k = above[i] / lip;
        col = toneAt(WR, (above[i] === 1 ? 1 : above[i] === 2 ? 0.7 : coursed(x, lip - above[i], seed + 8, 11, 22)) * (1 - k * 1.05), px, py);
      } else if (beside[i] <= side) {
        // a ledge down its side, a step above the floor
        const f = flagstone(x + 900, y + 700, seed + 90), sx = beside[i] - 1;
        col = toneAt(FR, f.v * (sx > side - 8 ? 0.45 : 0.85) + (sx === 0 ? 0.3 : 0), px, py);
      }
      if (col) K.px[i] = col;
    }
    K.g.putImageData(K.img, 0, 0);
    return { K, ax: 0, ay: 0, x0: x0, y0: y0, x1: x1, y1: y1 };
  },

  // What is near enough to the camera to draw (in screen units, at z = 0)
  view(m = 160) {
    const hw = VW / 2 / Cam.zoom + m, hh = VH / 2 / Cam.zoom + m;
    return { x0: Cam.x - hw, x1: Cam.x + hw, y0: Cam.y - hh, y1: Cam.y + hh + 120 };
  },
  seen(pic, v) { return pic.x1 > v.x0 && pic.x0 < v.x1 && pic.y1 > v.y0 && pic.y0 < v.y1; },
  near(x, y, v) { return x > v.x0 - 200 && x < v.x1 + 200 && scrY(x, y) > v.y0 - 300 && scrY(x, y) < v.y1 + 300; },

  // The painted floor: passages first, then the places over them, so that their walls stand in front.
  draw(g, r) {
    const M = g.getTransform(), v = this.view();
    g.save();
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.imageSmoothingEnabled = false;
    for (const pic of [...r.ways.map(w => w.pic), ...r.places.map(q => q.pic)]) {
      if (!this.seen(pic, v)) continue;
      const K = pic.K;
      g.drawImage(K.c, M.e + (K.ox + pic.ax) * APX, M.f + (K.oy + pic.ay) * APX, K.w * APX, K.h * APX);
    }
    g.restore();
  },
  // The props near the camera, to sort with the bodies
  set(r) {
    const v = this.view(260);
    r.set.props = r.props.filter(p => this.near(p.x, p.y, v));
    return r.set;
  },
  shafts(r) {
    const v = this.view(200), out = [];
    for (const s of r.shafts) if (this.near(s.x, s.y, v)) out.push({ x: s.x + Math.sin(G.time * 0.13 + s.i * 2) * 26, y: s.y, w: s.w, a: 1 + Math.sin(G.time * 0.4 + s.i * 1.9) * 0.28 });
    return out;
  },

  // On the floor, under everything: the threads of light, the shut doorways of an anchor's place, the shut portal
  ground(g, r) {
    const glow0 = roadNow().glow, v = this.view(300);
    g.save(); g.globalCompositeOperation = 'lighter';
    for (const t of r.threads) {
      // beads of light running out from the broken anchor toward the portal, and fading
      const k = Math.min(1, t.t / 1.2);
      for (let d = 70; d < 70 + 900 * k; d += 34) {
        const x = t.x + Math.cos(t.ang) * d, y = t.y + Math.sin(t.ang) * d, run = (d / 34 - G.time * 6) % 12;
        if (!this.near(x, y, v)) continue;
        const a = (1 - d / 1100) * (0.34 + (Math.abs(run) < 1.5 || Math.abs(run - 12) < 1.5 ? 0.6 : 0));
        glow(g, scrX(x, y), scrY(x, y, 6), 32, glow0, a);
        glow(g, scrX(x, y), scrY(x, y, 6), 9, '#ffffff', a * 0.6);
      }
    }
    // a shut place: a wall of the gate's light across each doorway
    for (const w of r.ways) if (r.shut.has(w.k)) for (const i of [0, 1]) {
      const [x, y] = w.doors[i], q = r.places[i ? w.b : w.a];
      if (!r.locked.has(q.i) || !this.near(x, y, v)) continue;
      const across = y === q.y || y === q.y + q.H, h = Dungeon.DOOR / 2;
      for (let s = -h; s <= h; s += 16) {
        const px = across ? x + s : x, py = across ? y : y + s;
        for (const z of [16, 52, 88]) glow(g, scrX(px, py), scrY(px, py, z + Math.sin(G.time * 5 + s * 0.1 + z) * 8), 26, glow0, 0.3 - z / 500);
      }
    }
    g.restore();
    if (!r.portal && this.near(r.gate.x, r.gate.y, v)) drawPortal(g, scrX(r.gate.x, r.gate.y), scrY(r.gate.x, r.gate.y, 58), 62, '#3a4258', G.time * 0.2);
  },
};

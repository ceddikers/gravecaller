'use strict';
// How a dungeon floor (world/floor.js) is painted. Each place is a kennel room of its own (bakeKennel), with doorways
// cut through its walls and ledges where passages come in. The passages are painted here: flagstones, a low wall
// along a far side, ledges down the others, and a lip falling away on a near side. Only what is near the camera is drawn.

const PASS = { wall: 70, step: 12, cornice: 8, lip: 46, side: 70 };   // a passage's walls, in ground units of height (or width)

const FloorArt = {
  // All at once (the checks, and anywhere a floor is made without the loading card)
  build(r) { const g = this.buildSteps(r); while (!g.next().done); },
  // A step at a time: it yields inside each room's painting, and yields 'room' as each room or passage is done, which
  // the loading card counts (ui/loading.js)
  *buildSteps(r) {
    const look = floorLook(G.gate, r.n || 0);
    r.look = look;
    r.art = look.main;
    r.arena = { torches: [] };
    r.props = [];
    r.shafts = [];
    r.veins = []; r.eyes = [];
    for (const q of r.places) {
      const A = look.art(q), gaps = { n: [], s: [], w: [], e: [] }, h = Dungeon.DOOR / 2;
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
      // its lights: lamps on the back wall's pillars, fire bowls down its sides, and its own fires (some gates fewer)
      let torches = kennelPillars(q.W).filter(x => x > 40 && x < q.W - 40 && !inGap(gaps.n, x, 60)).map(x => ({ x, y: -KB.ledgeD + 2, z: KB.ledgeH + 92 }));
      for (const y of kennelSpots(q.H, [0.33, 0.67])) for (const [x, s] of [[-40, gaps.w], [q.W + 40, gaps.e]]) if (!inGap(s, y, 90)) torches.push({ x, y, z: KB.ledgeH + 42, base: KB.ledgeH, stand: true, r: 540 });
      if (look.lamps < 1) torches = torches.filter((t, k) => hash2(q.i, k, 91) < look.lamps || k === 0);
      for (const b of local) if (b.k === 'camp') torches.push({ x: b.x, y: b.y, z: 14, base: 0, stand: true, camp: true, r: 700 });
      for (const b of local) if (b.k === 'fire') torches.push({ x: b.x, y: b.y, z: 42, base: 0, stand: true, r: 430 });
      const room = { i: q.i + 1 + (r.n || 0) * 31, W: q.W, H: q.H, def: { ...q.lay, layout: q.layout }, blocks: local, arena: { torches }, gaps };
      const set = yield* bakeKennelSteps(room, A);
      q.seed = room.i * 13 + 5; q.wet = !!A.wet;   // (as bakeKennel seeds its flagstones; and whether it's under water)
      for (const t of torches) if (!t.stand) bracket(set.K, t.x, t.y, t.z);
      if (look.paint) look.paint(set.K, q, r, A);
      // where it goes: whole art pixels, so its pixels sit on the same grid as everything else
      const ax = Math.round(q.x * ART_S), ay = Math.round(q.y * TILT * ART_S);
      q.pic = { K: set.K, ax, ay, x0: (set.K.ox + ax) / ART_S, y0: (set.K.oy + ay) / ART_S, x1: (set.K.ox + ax + set.K.w) / ART_S, y1: (set.K.oy + ay + set.K.h) / ART_S };
      const base = r.arena.torches.length;
      for (const t of torches) r.arena.torches.push({ ...t, x: t.x + q.x, y: t.y + q.y, col: A.light, flame: A.flame });
      for (const pr of set.props) r.props.push({ ...pr, x: pr.x + q.x, y: pr.y + q.y, fire: pr.fire === undefined ? undefined : pr.fire + base });
      for (let i = 0; i < 2; i++) r.shafts.push({ x: q.x + q.W * (0.25 + i * 0.5), y: q.y + q.H * (0.4 + 0.2 * i), w: 60 + i * 40, i: q.i * 2 + i });
      yield 'room';
    }
    for (const w of r.ways) { w.pic = this.passage(w, look.art(r.places[r.places[w.a].hops >= r.places[w.b].hops ? w.a : w.b]), r.ways.length + w.k * 7 + (r.n || 0) * 101); yield 'room'; }
    r.set = { K: null, props: [] };
    r.water = r.places.some(q => q.wet) ? Water.make() : null;   // (ripples and splashes where it's flooded: world/water.js)
    r.petals = look.petals ? Petals.make(r, look.petals) : null;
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
  // A crack opening in a hall's floor: jagged splits run out from a point and widen into a hole with a hot rim, then
  // whatever was under the floor climbs out (it comes up in its own rising pose) and the hole closes behind it.
  rifts(g, list) {
    if (!list.length) return;
    const L = PixLayer.begin(g), [hot, mid, deep, deeper] = fxTones('#ff4a3a'), white = packRGB(255, 236, 220), pit = packRGB(8, 4, 12), lip = packRGB(40, 14, 22);
    for (const o of list) {
      const k = Math.min(1, o.t / o.dur), shut = o.done ? Math.max(0, 1 - (o.t - o.dur) / 0.6) : 1, X = Math.round(scrX(o.x, o.y) * ART_S), Y = Math.round(scrY(o.x, o.y) * ART_S);
      const R = (3 + 13 * Math.min(1, k * 1.4)) * shut, beat = Math.floor(G.time * 10 + o.seed) % 2;
      // the splits, longer as it opens: nearly straight, a kink now and then, thick by the hole and thin at the tip
      for (let c = 0; c < 6; c++) {
        const a0 = (c / 6) * TAU + (hash2(c, 1, o.seed) - 0.5) * 0.7, len = (8 + 12 * hash2(c, 2, o.seed)) * Math.min(1, k * 1.8) * shut + R;
        let x = X, y = Y, a = a0;
        for (let d = 0; d < len; d++) {
          if (d % 5 === 4) a += (hash2(c, d, o.seed) - 0.5) * 0.6;
          x += Math.cos(a); y += Math.sin(a) * TILT;
          const ix = Math.round(x), iy = Math.round(y), f = d / len;
          L.dot(ix, iy + 1, deeper);
          L.dot(ix, iy, f > 0.85 ? deep : d < R + 2 ? (beat ? white : hot) : mid);
          if (f < 0.4 && d > R) L.dot(ix + (Math.abs(Math.sin(a)) > 0.7 ? 1 : 0), iy + (Math.abs(Math.sin(a)) > 0.7 ? 0 : 1), deep);
          if (c % 2 && d === Math.round(len * 0.5) && k > 0.5) for (let e = 1, b = a + 0.7, bx = x, by = y; e < len * 0.3; e++) { bx += Math.cos(b); by += Math.sin(b) * TILT; L.dot(Math.round(bx), Math.round(by), deep); }
        }
      }
      if (R < 1) continue;
      // the hole: a dark pit with a rough lip, a ring of hot rock round it
      L.oval(X, Y, R + 2, (R + 2) * TILT, deep);
      L.oval(X, Y, R + 1, (R + 1) * TILT, beat && k > 0.6 ? hot : mid);
      L.oval(X, Y, R, R * TILT, lip);
      L.oval(X, Y + 1, R - 1.5, (R - 1.5) * TILT, pit);
      // embers in the pit, and a few lumps of floor round the edge
      for (let i = 0; i < 6; i++) {
        const a = o.seed + i * 1.7 + G.time * 0.6, d = R * 0.5 * ((i * 37) % 10) / 10;
        if (bayer(i, Math.floor(G.time * 8)) < k) L.dot(Math.round(X + Math.cos(a) * d), Math.round(Y + 1 + Math.sin(a) * d * TILT), i % 2 ? hot : mid);
      }
      for (let i = 0; i < 5; i++) { const a = o.seed * 3 + i * 1.3; L.row(Math.round(X + Math.cos(a) * (R + 3)), Math.round(Y + Math.sin(a) * (R + 3) * TILT), 2, lip); }
    }
    L.end();
    // and its light, soft, brightest as it is about to open
    g.save(); g.globalCompositeOperation = 'lighter';
    for (const o of list) {
      const k = Math.min(1, o.t / o.dur), shut = o.done ? Math.max(0, 1 - (o.t - o.dur) / 0.6) : 1;
      glow(g, scrX(o.x, o.y), scrY(o.x, o.y, 6), 40 + 60 * k, '#ff4a3a', (0.12 + 0.3 * k) * shut);
      if (k > 0.75 && !o.done) glow(g, scrX(o.x, o.y), scrY(o.x, o.y, 4), 24, '#ffd0b0', (k - 0.75) * 1.6);
    }
    g.restore();
  },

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
    if (r.look && r.look.live) r.look.live(g, r);
    if (r.petals) Petals.drawFloor(g, r);
    if (r.rifts && r.rifts.length) this.rifts(g, r.rifts.filter(o => o.t > 0 && this.near(o.x, o.y, v)));
    if (!r.portal && this.near(r.gate.x, r.gate.y, v)) drawPortal(g, scrX(r.gate.x, r.gate.y), scrY(r.gate.x, r.gate.y, 58), 62, '#3a4258', G.time * 0.2);
  },
};

// ---------------------------------------------------------------- the map, as a carved slate chart

// The floor's map, painted in art pixels (UI_S) like the rest of the interface: a slate tablet in a riveted stone frame,
// the places he knows as raised flagstone slabs (tilted like the floor, with a lip in front), passages cut into the
// stone, places only glimpsed as chalk outlines, and a faint rune circle under it all. Kept until what he knows changes.
// W, H: art pixels. mini: the small corner map (a thin frame, no rune). Returns { c, X, Y } (X, Y: ground to art pixels).
const CHART = {
  slate: ['#090b12', '#0e111b', '#131826', '#192031', '#1f283b'],
  stone: ['#1a1f2e', '#262d42', '#343d56', '#46506c', '#5c6884', '#7c88a4'],
  frame: ['#05060b', '#1c2030', '#2c3246', '#3e465e', '#59627c'],
  chalk: '#56607e', trench: ['#07090f', '#0d1019', '#141a28'], shut: ['#2a0c22', '#5a1840', '#a03070'],
};
FloorArt.chart = function (r, W, H, mini) {
  const key = [W, H, mini, r.places.map(q => (q.seen ? 2 : q.known ? 1 : 0)).join(''), r.ways.map(w => (w.seen ? (r.shut.has(w.k) ? 2 : 1) : 0)).join(''), !!r.portal, !!r.fire, r.anchors.map(a => +a.broken).join('')].join('|');
  const kept = (r.charts = r.charts || {});
  if (kept[key]) return kept[key];
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'), img = g.createImageData(W, H), px = new Uint32Array(img.data.buffer);
  const P = h => packRGB(...hexRGB(h)), SL = CHART.slate.map(P), ST = CHART.stone.map(P), FR = CHART.frame.map(P), TR = CHART.trench.map(P), SH = CHART.shut.map(P), CH = P(CHART.chalk);
  const glow = hexRGB(roadNow().glow), G2 = packRGB(...mixRGB([20, 26, 44], glow, 0.55)), G1 = packRGB(...mixRGB([14, 18, 30], glow, 0.25));
  const put = (x, y, v) => { if (x >= 0 && y >= 0 && x < W && y < H) px[y * W + x] = v; };
  const rect = (x, y, w, h, v) => { for (let j = Math.max(0, y); j < Math.min(H, y + h); j++) for (let i = Math.max(0, x); i < Math.min(W, x + w); i++) px[j * W + i] = v; };
  const tone = (R, v, x, y) => R[clamp(Math.floor(v * (R.length - 1) + bayer(x, y)), 0, R.length - 1)];
  const B = mini ? 3 : 7, top = mini ? 0 : 18, foot = mini ? 0 : 16;

  // slate: lighter toward the middle, speckled, with a few cracks
  const cx = W / 2, cy = (H + top - foot) / 2;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const d = Math.hypot((x - cx) / W, (y - cy) / H) * 1.7;
    let v = 0.62 - d * 0.5 + (hash2(x >> 1, y >> 1, 7) - 0.5) * 0.1;
    if (hash2(x, y, 3) > 0.985) v += 0.18;
    px[y * W + x] = tone(SL, clamp(v, 0, 1), x, y);
  }
  for (let n = 0; n < (mini ? 3 : 9); n++) {
    let x = hash2(n, 1, 11) * W, y = hash2(n, 2, 11) * H, a = hash2(n, 3, 11) * TAU;
    for (let s = 0; s < (mini ? 12 : 40); s++) { a += (hash2(n, s, 12) - 0.5) * 0.9; x += Math.cos(a); y += Math.sin(a) * 0.7; put(Math.round(x), Math.round(y), SL[0]); }
  }
  // a rune circle, cut faintly into the slate
  if (!mini) {
    const R0 = Math.min(W, H) * 0.36;
    for (let a = 0; a < TAU; a += 0.6 / R0) {
      for (const [rr, v] of [[R0, G1], [R0 - 4, G1], [R0 - 12, G1]]) put(Math.round(cx + Math.cos(a) * rr * 1.5), Math.round(cy + Math.sin(a) * rr * 0.62), v);
      if (Math.abs(((a / TAU * 24) % 1) - 0.5) > 0.47) for (let t = 4; t < 12; t++) put(Math.round(cx + Math.cos(a) * (R0 - t) * 1.5), Math.round(cy + Math.sin(a) * (R0 - t) * 0.62), G1);
    }
  }

  // where things go
  const m = B + (mini ? 5 : 12), aw = W - m * 2, ah = H - m * 2 - top - foot, k = Math.min(aw / r.W, ah / (r.H * TILT));
  const ox = Math.round((W - r.W * k) / 2), oy = Math.round(top + m + (ah - r.H * TILT * k) / 2);
  const X = v => Math.round(ox + v * k), Y = v => Math.round(oy + v * TILT * k), lip = mini ? 1 : 3;

  // passages, cut into the stone
  for (const w of r.ways) if (w.seen) for (const f of w.floor) {
    const a = X(f.x), b = Y(f.y), e = Math.max(a + 1, X(f.x + f.w)), d = Math.max(b + 1, Y(f.y + f.h)), shut = r.shut.has(w.k);
    rect(a - 1, b - 1, e - a + 2, d - b + 2, FR[0]);
    // a worn path of smaller stones, lit down its middle (or the gate's red where it is shut)
    for (let y = b; y < d; y++) for (let x = a; x < e; x++) {
      const edge = x === a || x === e - 1 || y === b || y === d - 1, mid = Math.min(x - a, e - 1 - x, y - b, d - 1 - y);
      const v = edge ? 0.18 : 0.3 + Math.min(0.2, mid * 0.05) + (hash2(x >> 1, y >> 1, 5) > 0.75 ? -0.12 : 0);
      put(x, y, shut ? tone(SH, v + 0.2, x, y) : tone(ST, v, x, y));
    }
  }
  // places: raised slabs of flagstone, or chalk outlines
  for (const q of r.places) {
    if (!q.known) continue;
    const a = X(q.x), b = Y(q.y), e = X(q.x + q.W), d = Y(q.y + q.H);
    if (!q.seen) {
      for (let x = a; x < e; x++) if ((x - a) % 4 < 2) { put(x, b, CH); put(x, d - 1, CH); }
      for (let y = b; y < d; y++) if ((y - b) % 4 < 2) { put(a, y, CH); put(e - 1, y, CH); }
      continue;
    }
    rect(a - 1, b - 1, e - a + 2, d - b + lip + 2, FR[0]);
    for (let y = b; y < d; y++) for (let x = a; x < e; x++) {
      // flagstones, 7 by 4, offset each row
      const row = Math.floor((y - b) / 4), u = x - a + (row & 1) * 3, joint = (y - b) % 4 === 3 || u % 7 === 6;
      let v = joint ? 0.12 : 0.5 + (hash2(Math.floor(u / 7), row, q.i) - 0.5) * 0.22;
      if (y === b) v = 0.95; else if (y === b + 1) v += 0.12;
      if (x === a || x === e - 1) v -= 0.1;
      v -= ((y - b) / Math.max(1, d - b)) * 0.12;
      put(x, y, tone(ST, clamp(v, 0, 1), x, y));
    }
    for (let y = d; y < d + lip; y++) for (let x = a; x < e; x++) put(x, y, tone(ST, 0.22 - (y - d) * 0.06, x, y));   // its front face
    for (let x = a + 1; x < e - 1; x++) put(x, b, G2);                                                          // the far edge catches the gate's light
    // a medallion where something he found stands
    const a1 = r.anchors.find(z => z.place === q.i), at = a1 ? [X(a1.x), Y(a1.y)] : q.job === 'camp' || q.job === 'portal' ? [X(q.cx), Y(q.job === 'portal' ? r.gate.y : q.cy)] : null;
    if (at && !mini) {
      const [mx, my] = at;
      for (let j = -8; j <= 8; j++) for (let i = -11; i <= 11; i++) { const e2 = (i / 11.5) ** 2 + (j / 8.5) ** 2; if (e2 < 1) put(mx + i, my + j, e2 > 0.72 ? (j < 0 ? ST[4] : ST[1]) : tone(SL, 0.3, mx + i, my + j)); }
    }
  }

  // the frame: dark, carved stone lit from above, dark; rivets in the corners and along the sides
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const e = Math.min(x, y, W - 1 - x, H - 1 - y);
    if (e >= B) continue;
    let v;
    if (e === 0 || e === B - 1) v = FR[0];
    else { const lit = (y < B && x >= y) || (x < B && y >= x) ? 1 : 0; v = tone(FR, (lit ? 0.75 : 0.35) + (hash2(x >> 2, y >> 2, 9) - 0.5) * 0.2 - (e === B - 2 ? 0.2 : 0), x, y); }
    px[y * W + x] = v;
  }
  if (!mini) {
    for (let x = B; x < W - B; x++) put(x, B, G1);
    const rivet = (rx, ry) => { for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const d = i * i + j * j; if (d <= 5) put(rx + i, ry + j, d === 0 || (i === -1 && j === -1) ? FR[4] : d <= 2 ? FR[3] : FR[0]); } };
    for (const rx of [B >> 1, W - 1 - (B >> 1)]) for (let ry = B >> 1; ry < H; ry += Math.max(24, Math.floor((H - B) / 6))) rivet(rx, ry);
    rivet(W - 1 - (B >> 1), H - 1 - (B >> 1));
    // a plaque for the gate's name, and a strip along the foot for the key
    const pw = Math.min(150, W - 40), px0 = Math.round((W - pw) / 2);
    rect(px0, 2, pw, top + 2, FR[0]);
    for (let y = 3; y < top + 3; y++) for (let x = px0 + 1; x < px0 + pw - 1; x++) put(x, y, tone(FR, y === 3 ? 0.95 : 0.55 - (y - 3) * 0.02, x, y));
    for (let x = px0 + 4; x < px0 + pw - 4; x++) put(x, top + 1, G2);
    for (let x = B + 4; x < W - B - 4; x++) { put(x, H - B - foot - 1, FR[0]); put(x, H - B - foot, FR[2]); }
  }
  g.putImageData(img, 0, 0);
  return (kept[key] = { c, X, Y, k, ox, oy });
};

// The map's legend: a slim slate panel in the same frame, with a plaque, a line between groups, and for each row a stone
// medallion (for an icon) or a little swatch of what it explains. rows: [{ y, kind }] in art pixels, kind one of
// 'med', 'slab', 'chalk', 'path', 'sealed', 'sep'. The icons and words go on top (world/floor.js).
FloorArt.legend = function (W, H, rows) {
  const key = 'legend' + W + ',' + H + rows.map(q => q.kind + q.y).join();
  const kept = (FloorArt.kept = FloorArt.kept || {});
  if (kept[key]) return kept[key];
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'), img = g.createImageData(W, H), px = new Uint32Array(img.data.buffer);
  const P = h => packRGB(...hexRGB(h)), SL = CHART.slate.map(P), ST = CHART.stone.map(P), FR = CHART.frame.map(P), SH = CHART.shut.map(P), CH = P(CHART.chalk);
  const glow = hexRGB(roadNow().glow), G2 = packRGB(...mixRGB([20, 26, 44], glow, 0.55)), G1 = packRGB(...mixRGB([14, 18, 30], glow, 0.3)), GL = P(roadNow().glow);
  const put = (x, y, v) => { if (x >= 0 && y >= 0 && x < W && y < H) px[y * W + x] = v; };
  const tone = (R, v, x, y) => R[clamp(Math.floor(v * (R.length - 1) + bayer(x, y)), 0, R.length - 1)];
  const B = 7, top = 18;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let v = 0.5 - Math.abs(x / W - 0.5) * 0.4 - y / H * 0.15 + (hash2(x >> 1, y >> 1, 17) - 0.5) * 0.1;
    if (hash2(x, y, 13) > 0.988) v += 0.18;
    const e = Math.min(x, y, W - 1 - x, H - 1 - y);
    if (e < B) { const lit = (y < B && x >= y) || (x < B && y >= x); px[y * W + x] = e === 0 || e === B - 1 ? FR[0] : tone(FR, (lit ? 0.75 : 0.35) + (hash2(x >> 2, y >> 2, 19) - 0.5) * 0.2 - (e === B - 2 ? 0.2 : 0), x, y); }
    else px[y * W + x] = tone(SL, clamp(v, 0, 1), x, y);
  }
  for (let x = B; x < W - B; x++) put(x, B, G1);
  const rivet = (rx, ry) => { for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const d = i * i + j * j; if (d <= 5) put(rx + i, ry + j, d === 0 || (i === -1 && j === -1) ? FR[4] : d <= 2 ? FR[3] : FR[0]); } };
  for (const rx of [B >> 1, W - 1 - (B >> 1)]) for (const ry of [B >> 1, H - 1 - (B >> 1)]) rivet(rx, ry);
  // the plaque
  const pw = W - 30, p0 = 15;
  for (let y = 2; y < top + 4; y++) for (let x = p0; x < p0 + pw; x++) put(x, y, y === 2 || y === top + 3 || x === p0 || x === p0 + pw - 1 ? FR[0] : tone(FR, y === 3 ? 0.95 : 0.55 - (y - 3) * 0.02, x, y));
  for (let x = p0 + 4; x < p0 + pw - 4; x++) put(x, top + 1, G2);
  const MX = 22;   // where the medallions and swatches stand
  for (const q of rows) {
    const y = q.y;
    if (q.kind === 'sep') {
      // a carved line with a diamond in it
      for (let x = B + 6; x < W - B - 6; x++) { put(x, y, FR[0]); put(x, y + 1, FR[2]); }
      for (let j = -2; j <= 2; j++) for (let i = -2 + Math.abs(j); i <= 2 - Math.abs(j); i++) put(W >> 1, y + j, Math.abs(i) + Math.abs(j) === 2 ? FR[0] : GL);
    } else if (q.kind === 'med') {
      for (let j = -8; j <= 8; j++) for (let i = -11; i <= 11; i++) { const e2 = (i / 11.5) ** 2 + (j / 8.5) ** 2; if (e2 < 1) put(MX + i, y + j, e2 > 0.72 ? (j < 0 ? ST[4] : ST[1]) : tone(SL, 0.3, MX + i, y + j)); }
    } else {
      const a = MX - 10, b = y - 5, e = MX + 10, d = y + 4;
      if (q.kind === 'chalk') { for (let x = a; x < e; x++) if ((x - a) % 4 < 2) { put(x, b, CH); put(x, d - 1, CH); } for (let yy = b; yy < d; yy++) if ((yy - b) % 4 < 2) { put(a, yy, CH); put(e - 1, yy, CH); } continue; }
      if (q.kind === 'path') { for (let yy = y - 2; yy <= y + 2; yy++) for (let x = a - 2; x < e + 2; x++) put(x, yy, yy === y - 2 || yy === y + 2 ? FR[0] : tone(ST, 0.35, x, yy)); continue; }
      for (let yy = b - 1; yy < d + 4; yy++) for (let x = a - 1; x <= e; x++) put(x, yy, FR[0]);
      for (let yy = b; yy < d; yy++) for (let x = a; x < e; x++) { const row = Math.floor((yy - b) / 4), u = x - a + (row & 1) * 3, joint = (yy - b) % 4 === 3 || u % 7 === 6; put(x, yy, yy === b ? G2 : tone(ST, joint ? 0.12 : 0.5, x, yy)); }
      for (let yy = d; yy < d + 3; yy++) for (let x = a; x < e; x++) put(x, yy, tone(ST, 0.2, x, yy));
      if (q.kind === 'sealed') for (let x = a - 2; x <= e + 1; x++) for (const yy of [b - 2, d + 4]) put(x, yy, GL), (x === a - 2 || x === e + 1) && (() => { for (let k = b - 2; k <= d + 4; k++) put(x, k, GL); })();
    }
  }
  g.putImageData(img, 0, 0);
  return (kept[key] = c);
};

// ---------------------------------------------------------------- each gate's three floors

// Every gate's floors use its road's palettes, and each changes in its own way from the way in down to the boss
// (floor n: 0, 1, 2). art(q): a place's palette. main: the floor's light and air. lamps: the share of lamps still lit.
// paint(K, q, r, A): what is added to a place once it's baked. live(g, r): drawn on the floor each frame.
// tick(dt, r): sounds and loose bits in the air.
//   kennel: warm lamps, then the cold ghost-fire of the lower kennels, then the scorched pit and its embers
//   chapel: the water comes up: dry stone, then the deeper rooms flooded, then the moonlit nave under water, and a bell
//   silk: the light goes: fewer lanterns each floor, more silk in the corners, and on the last, eyes in the dark
//   hall: the oaths decay: a kept vigil, then cracks and dropped swords, then black marble and swords planted like graves
//   stair: Thole's rot creeps up: clean stone, then veins in the deeper rooms, then veins everywhere, and they pulse
//   garden: the blossom gathers: a quarter, a half, then most of what lies in her garden; loose petals blow about
//     as anyone runs through them (pixel/petals.js... see Petals below)
//   grove: its keeper comes closer: scraps of shed skin and the scratch of a blade's tip, then whole skins, gouges where
//     a greatsword was dragged and swung, and some blood, then torn skins, deep crossing cuts and a lot more blood; and
//     the last floor coils round the portal (the 'coil' shape in world/dungeon-gen.js)
function floorLook(gate, n) {
  const ART = ROOM_ART, own = (a, more) => ({ ...a, ...more });
  const L = {
    kennel: () => ({
      art: q => n === 0 ? ART.kennel : n === 1 ? (q.hops === 0 ? ART.kennel : ART.deep) : own(ART.pit, { empty: false }),
      main: n === 0 ? ART.kennel : n === 1 ? ART.deep : ART.pit, lamps: 1,
      paint: n === 2 ? (K, q, r, A) => scorch(K, q, A) : null,
      tick: n === 2 ? (dt, r) => embers(dt, r) : null,
    }),
    chapel: () => ({
      art: q => n === 0 ? own(ART.cloister, { wet: false }) : n === 1 ? own(ART.cloister, { wet: q.hops >= 2 }) : own(ART.nave, { wet: true, empty: true }),
      main: n === 2 ? ART.nave : ART.cloister, lamps: 1,
      tick: n ? (dt, r) => { r.bell = (r.bell || (n === 1 ? 30 : 14)) - dt; if (r.bell <= 0) { r.bell = n === 1 ? 44 : 22; Sfx.play('toll'); } } : null,
    }),
    silk: () => ({
      art: q => n === 2 ? own(ART.larder, { amb: ART.larder.amb.map(v => v * 0.82) }) : n === 1 ? own(ART.burrow, { amb: ART.burrow.amb.map(v => v * 0.9) }) : ART.burrow,
      main: n === 2 ? own(ART.larder, { amb: ART.larder.amb.map(v => v * 0.82) }) : ART.burrow, lamps: [1, 0.55, 0.3][n],
      paint: (K, q, r, A) => { silkCorners(K, q, A, [2, 5, 9][n]); if (n) eyesFor(q, r, n === 2 ? 5 : 1); },
      live: (g, r) => drawEyes(g, r),
    }),
    hall: () => ({
      art: q => n === 2 ? ART.hall : ART.vigil,
      main: n === 2 ? ART.hall : ART.vigil, lamps: 1,
      paint: n ? (K, q, r, A) => { cracks(K, q, A, n === 1 ? 5 : 11, n === 2); swords(K, q, n === 1 ? 3 : 2, n === 2); } : null,
    }),
    stair: () => ({
      art: q => n === 2 ? ART.watch : ART.stair,
      main: n === 2 ? ART.watch : ART.stair, lamps: 1,
      paint: n ? (K, q, r) => veins(K, q, r, n === 1 ? Math.min(4, q.hops) : 4 + Math.min(4, q.hops), n === 1 ? 70 + q.hops * 25 : 150 + q.hops * 20, n === 2) : null,
      live: n === 2 ? (g, r) => pulseVeins(g, r) : null,
    }),
    garden: () => {
      const k = [0.25, 0.5, 0.85][n], A = own(ART.blossom, { petalK: k * 0.22, petalAir: Math.round(54 * k) });   // (the rest of the petals lie loose: Petals)
      return { art: () => A, main: A, lamps: 1, petals: k };
    },
    gallows: () => ({ art: () => ART.gallows, main: ART.gallows, lamps: 1 }),
    // moon: the moonlight turns: cold and blue, then a red edge to it, then red, as his hall gets closer
    moon: () => {
      const A = own(ART.moonway, [{}, { amb: [0.56, 0.5, 0.66], light: [220, 170, 200] }, { amb: [0.62, 0.42, 0.5], light: [255, 130, 140], shaft: '#ffb0b8' }][n]);
      return { art: () => A, main: A, lamps: [1, 0.7, 0.4][n] };
    },
    grove: () => ({
      art: () => ART.mire, main: ART.mire, lamps: 1,
      paint: (K, q, r, A) => { gouges(K, q, A, n, r); skins(K, q, A, [1, 2, 2][n], [0.6, 1.2, 1.7][n], r, n === 2); },
    }),
  };
  return (L[gate] || L.kennel)();
}

// Paints straight into a baked place (as petalDrifts does). put(X, Y, colour) in the place's own art pixels, only over
// what is painted already; floor(x, y): whether a point (ground units, the place's own) is open floor.
function paintPlace(K, q, fn) {
  const img = K.g.getImageData(0, 0, K.w, K.h), px = new Uint32Array(img.data.buffer);
  const put = (X, Y, c) => { X = Math.round(X) - K.ox; Y = Math.round(Y) - K.oy; if (X >= 0 && Y >= 0 && X < K.w && Y < K.h && px[Y * K.w + X]) px[Y * K.w + X] = c; };
  const floor = (x, y, m = 14) => x > m && x < q.W - m && y > m && y < q.H - m && !Blocks.at(x, y, m, q.lay.blocks);
  fn(put, floor, (x, y) => [x * ART_S, y * TILT * ART_S]);
  K.g.putImageData(img, 0, 0);
}

// kennel 3: embers drifting up out of the floor round him
function embers(dt, r) {
  const v = FloorArt.view(0);
  for (let k = 0; k < 2; k++) if (Math.random() < dt * 7) {
    const x = rand(v.x0, v.x1), y = rand(v.y0, v.y1) / TILT;
    if (Floor.inWalk(x, y)) FX.bit(x, y, { z: 2, vx: rand(-20, 20), vy: rand(-10, 10), vz: rand(50, 120), life: rand(1.2, 2.2), cols: ['#ffd27a', '#ff7a2a', '#a8280c'] });
  }
}

// silk: sheets of web across the corners of the floor and up the back wall, more on each floor
function silkCorners(K, q, A, n) {
  const R = seeded(q.i * 11 + 9), C = (A.cloth || ['#6c607c', '#a89cb8', '#e4dcee']).map(PK), aW = q.W * ART_S, aF = q.H * TILT * ART_S;
  paintPlace(K, q, put => {
    const fans = [[0, 0, 0], [aW, 0, Math.PI / 2], [0, aF, -Math.PI / 2], [aW, aF, Math.PI]].slice(0, Math.min(4, n));
    for (let k = 4; k < n; k++) fans.push([30 + R() * (aW - 60), -2, null]);
    for (const [cx, cy, a0] of fans) {
      const span = a0 === null ? Math.PI : Math.PI / 2, from = a0 === null ? 0 : a0, rad = 26 + R() * 30 + n * 2, spokes = 6 + Math.floor(R() * 3);
      for (let s = 0; s <= spokes; s++) {
        const a = from + span * s / spokes;
        for (let d = 2; d < rad; d++) if (bayer(Math.round(cx + Math.cos(a) * d), Math.round(cy + Math.sin(a) * d * 0.8)) < 0.9) put(cx + Math.cos(a) * d, cy + Math.sin(a) * d * 0.8, C[d > rad * 0.6 ? 1 : 2]);
      }
      // the threads across, sagging a little toward the corner
      for (let ring = 7; ring < rad; ring += 6 + Math.floor(R() * 3)) for (let s = 0; s < spokes; s++) {
        const a = from + span * s / spokes, b = from + span * (s + 1) / spokes;
        for (let t = 0; t <= 1; t += 1 / ring) {
          const aa = a + (b - a) * t, dd = ring - Math.sin(t * Math.PI) * 2.4;
          const X = cx + Math.cos(aa) * dd, Y = cy + Math.sin(aa) * dd * 0.8;
          if (bayer(Math.round(X), Math.round(Y)) < 0.75) put(X, Y, C[ring > rad * 0.6 ? 0 : 1]);
        }
      }
    }
  });
}
// silk 2 and 3: eyes in the dark, low along the back wall and in the far corners. They shut when he comes near.
function eyesFor(q, r, n) {
  const R = seeded(q.i * 17 + r.n * 5);
  for (let k = 0; k < n; k++) r.eyes.push({ x: q.x + 60 + R() * (q.W - 120), y: q.y + (R() < 0.6 ? -10 : 40 + R() * 60), z: 18 + R() * 60, seed: R() * 100, wide: R() < 0.3 });
}
function drawEyes(g, r) {
  const v = FloorArt.view(100), p = G.player, L = PixLayer.begin(g), hot = PK('#ff8cb4'), core = PK('#fff0f6'), lights = [];
  for (const e of r.eyes) {
    if (!FloorArt.near(e.x, e.y, v)) continue;
    const near = dist(p, e) < 360, open = !near && Math.sin(G.time * 0.7 + e.seed) > -0.4 && modp(G.time * 0.9 + e.seed, 5.3) > 0.18;
    e.k = chase(e.k || 0, open ? 1 : 0, open ? 1.2 : 9, 1 / 60);
    if (e.k < 0.3) continue;
    const X = Math.round(e.x * ART_S), Y = Math.round(scrY(e.x, e.y, e.z) * ART_S);
    for (const [ox, oy] of e.wide ? [[-4, 0], [-1, -1], [2, -1], [5, 0]] : [[-2, 0], [2, 0]]) { L.dot(X + ox, Y + oy, e.k > 0.8 ? core : hot); L.dot(X + ox + 1, Y + oy, hot); L.dot(X + ox, Y + oy + 1, hot); }
    lights.push(e);
  }
  L.end();
  g.save(); g.globalCompositeOperation = 'lighter';
  for (const e of lights) glow(g, scrX(e.x, e.y), scrY(e.x, e.y, e.z), 22, '#ff5c96', 0.22 * e.k);
  g.restore();
}

function pulseVeins(g, r) {
  const v = FloorArt.view(60), T = G.time;
  g.save(); g.globalCompositeOperation = 'lighter';
  for (const b of r.veins) {
    if (!FloorArt.near(b.x, b.y, v)) continue;
    const k = Math.max(0, Math.sin(T * 2.4 - b.d * 0.05));
    if (k > 0.05) glow(g, scrX(b.x, b.y), scrY(b.x, b.y, 2), 7 + k * 5, '#8fd024', 0.16 * k * k);
  }
  g.restore();
}


// ---------------------------------------------------------------- painting things into the stone, naturally

// Points spread out evenly but not in a grid (each at least d from the rest), where ok(x, y) allows. Ground units.
function spread(R, n, d, ok, q, tries = 30) {
  const out = [];
  for (let k = 0; k < n * tries && out.length < n; k++) {
    const x = 60 + R() * (q.W - 120), y = 60 + R() * (q.H - 120);
    if (ok(x, y) && out.every(([a, b]) => Math.hypot(a - x, b - y) > d)) out.push([x, y]);
  }
  return out;
}
// Smooth noise, 0 to 1, of a point (in whatever units, s: how big its blobs are)
function vnoise(x, y, s, k) {
  x /= s; y /= s;
  const X = Math.floor(x), Y = Math.floor(y), u = smooth(x - X), v = smooth(y - Y);
  return lerp(lerp(hash2(X, Y, k), hash2(X + 1, Y, k), u), lerp(hash2(X, Y + 1, k), hash2(X + 1, Y + 1, k), u), v);
}
// Whether the place's own art pixel (X, Y) is a joint between its flagstones (q.seed: the seed it was baked with)
const jointAt = (q, X, Y) => flagstone(Math.round(X), Math.round(Y), q.seed).joint;

// kennel 3: scorched stone where the fires were: soot with a ragged edge, ash, an ember still in it. Most of it by the fire
// bowls down the walls, and a little further out.
function scorch(K, q, A) {
  const R = seeded(q.i * 7 + 3), soot = [PK('#0c0606'), PK('#1c0e0a'), PK('#2e1810')], ash = PK('#6a5a52'), ember = [PK('#ff7a2a'), PK('#ffc860')];
  paintPlace(K, q, (put, floor, at) => {
    const spots = kennelSpots(q.H, [0.33, 0.67]).flatMap(y => [[50, y], [q.W - 50, y]]).filter(() => R() < 0.7);
    spots.push(...spread(R, 2 + Math.floor(R() * 2), 360, (x, y) => floor(x, y, 80), q));
    for (const [x, y] of spots) {
      const rr = 60 + R() * 70, [X, Y] = at(x, y), RX = rr * ART_S, RY = RX * TILT, sd = R() * 99;
      for (let j = -RY * 1.4; j <= RY * 1.4; j++) for (let i = -RX * 1.4; i <= RX * 1.4; i++) {
        const d = Math.hypot(i / RX, j / RY) - (vnoise(X + i, Y + j, 9, sd) - 0.5) * 0.7 - (vnoise(X + i, Y + j, 3, sd + 1) - 0.5) * 0.25;
        if (d > 1 || !floor(x + i / ART_S, y + j / ART_S / TILT, 4)) continue;
        if (bayer(X + i, Y + j) < (1 - d) * 1.5) put(X + i, Y + j, soot[d < 0.35 ? 0 : d < 0.7 ? 1 : 2]);
        else if (hash2(X + i, Y + j, 6) > 0.96) put(X + i, Y + j, ash);
        if (d < 0.25 && hash2(X + i, Y + j, 7) > 0.99) put(X + i, Y + j, ember[hash2(i, j, 8) > 0.5 ? 1 : 0]);
      }
    }
  });
}

// hall: cracks the way stone cracks: across one flagstone from a point, nearly straight, thin at the ends, stopping at
// the joint. A few branch; on the last floor some run on into the next stone, and they're closer together.
function cracks(K, q, A, n, wide) {
  const R = seeded(q.i * 23 + 1), dark = PK(A.floor[0]), mid = PK(A.floor[1]), lit = PK(A.floor[4]);
  paintPlace(K, q, (put, floor, at) => {
    const run = (X, Y, a, len, across, w) => {
      let crossed = 0;
      for (let d = 1; d < len; d++) {
        if (d % 3 === 0) a += (R() - 0.5) * 0.35;
        X += Math.cos(a); Y += Math.sin(a) * 0.62;
        if (!floor(X / ART_S, Y / ART_S / TILT, 8)) return;
        if (jointAt(q, X, Y)) { if (crossed >= across) return; crossed++; continue; }
        const thick = w && d < len * 0.45;
        put(X, Y, d > len * 0.8 ? mid : dark);
        if (thick) { put(X, Y + 1, lit); if (d < len * 0.2) put(X + (Math.abs(Math.sin(a)) > 0.7 ? 1 : 0), Y + (Math.abs(Math.sin(a)) > 0.7 ? 0 : -1), dark); }
        if (d > 4 && d < len * 0.6 && R() < 0.06) run(X, Y, a + (R() < 0.5 ? 1 : -1) * (0.5 + R() * 0.5), len * 0.35, 0, false);
      }
    };
    for (const [x, y] of spread(R, n, wide ? 150 : 230, (x, y) => floor(x, y, 40), q)) {
      const [X, Y] = at(x, y);
      if (jointAt(q, X, Y)) continue;
      const a = R() * TAU, len = 10 + R() * (wide ? 26 : 16), across = wide && R() < 0.5 ? 1 + Math.floor(R() * 2) : 0;
      run(X, Y, a, len, across, true);
      run(X, Y, a + Math.PI, len * (0.4 + R() * 0.4), across ? 1 : 0, true);
    }
  });
}

// hall: dropped swords lying near the walls, and on the last floor swords driven into the stone in loose clusters, as if
// where each group fell; all different, some leaning, some broken
function swords(K, q, lying, planted) {
  const R = seeded(q.i * 29 + 4), st = ['#1a1c24', '#3c404c', '#727888', '#b4bac6', '#e8ecf2'].map(PK), rust = PK('#7a4a2c'), grip = PK('#2a1a14'), gold = PK('#b08a48'), shade = PK('#05050a');
  paintPlace(K, q, (put, floor, at) => {
    const edge = (x, y) => Math.min(x, q.W - x, y, q.H - y);
    for (const [x, y] of spread(R, lying, 260, (x, y) => floor(x, y, 50) && edge(x, y) < 260, q)) {
      const [X, Y] = at(x, y), a = (R() - 0.5) * 0.8 + (R() < 0.5 ? 0 : Math.PI), c = Math.cos(a), sn = Math.sin(a) * 0.5;
      for (let i = 0; i < 19; i++) { put(X + c * i, Y + sn * i, st[i > 15 ? 4 : 3]); put(X + c * i, Y + sn * i + 1, st[1]); put(X + c * i + 1, Y + sn * i + 2, shade); }
      for (let j = -2; j <= 3; j++) put(X - c * 1.5 - sn * j * 0.5, Y + j, gold);
      for (let i = 2; i < 6; i++) put(X - c * i, Y - sn * i, grip);
    }
    if (!planted) return;
    const all = [];
    for (const [cx, cy] of spread(R, 2 + Math.floor(R() * 2) + (q.W * q.H > 1.8e6 ? 1 : 0), 420, (x, y) => floor(x, y, 120) && Math.abs(x - q.W / 2) > 150, q)) {
      const m = 3 + Math.floor(R() * 5);
      for (let t = 0; t < m * 12 && all.filter(s => s.c === cx).length < m; t++) {
        const a = R() * TAU, d = Math.sqrt(R()) * 120, x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d * 0.8;
        if (floor(x, y, 40) && all.every(s => Math.hypot(s.x - x, s.y - y) > 36)) all.push({ x, y, c: cx, lean: (R() - 0.5) * 2.2, tall: R() < 0.25 ? 9 + Math.floor(R() * 6) : 19 + Math.floor(R() * 4), rusty: R() < 0.4 });
      }
    }
    for (const s of all.sort((a, b) => a.y - b.y)) {
      const [X, Y] = at(s.x, s.y), T = s.tall, broken = T < 16;
      for (let i = 1; i < 9; i++) put(X + i, Y + Math.floor(i / 3), shade);
      for (const [i, j] of [[-3, 0], [-2, 1], [3, 0], [2, 1], [-1, 1], [1, 1]]) put(X + i, Y + j, st[0]);
      for (let j = 0; j < T; j++) { const lx = X + Math.round(s.lean * j / 10); put(lx - 1, Y - j, st[0]); put(lx, Y - j, s.rusty && hash2(j, X, 3) > 0.6 ? rust : st[j < 2 ? 2 : 3]); put(lx + 1, Y - j, st[1]); put(lx + 2, Y - j, st[0]); if (j > T - 3 && !broken) put(lx, Y - j, st[4]); }
      if (broken) { const lx = X + Math.round(s.lean * T / 10); put(lx, Y - T, st[4]); put(lx + 1, Y - T + 1, st[2]); continue; }   // (snapped off: no hilt)
      const gx = X + Math.round(s.lean * T / 10), gy = Y - T;
      for (let i = -4; i <= 5; i++) { put(gx + i, gy, gold); put(gx + i, gy + 1, st[0]); }
      for (let j = 1; j < 6; j++) put(gx, gy - j, grip), put(gx + 1, gy - j, grip);
      for (const [i, j] of [[0, 6], [1, 6], [0, 7], [1, 7]]) put(gx + i, gy - j, gold);
    }
  });
}

// stair: Thole's rot creeping along the joints between the flagstones from where it got in (the walls and doorways), as
// far as it has spread, staining the edges of the stones it passes, with beads of his green where joints meet. On the
// last floor those beads pulse (pulseVeins). n: where it gets in; far: how far it has crept (art pixels along the joints)
function veins(K, q, r, n, far, live) {
  const R = seeded(q.i * 31 + r.n * 3), rot = [PK('#3c6a12'), PK('#244a0c'), PK('#14280a')], stain = PK('#26321a'), bead = [PK('#5fa016'), PK('#f0ffa8')];
  const aW = Math.floor(q.W * ART_S), aF = Math.floor(q.H * TILT * ART_S), seen = new Map();
  paintPlace(K, q, (put, floor) => {
    const ok = (X, Y) => X > 2 && Y > 2 && X < aW - 2 && Y < aF - 2 && floor(X / ART_S, Y / ART_S / TILT, 6);
    for (let k = 0; k < n; k++) {
      // in from a wall: find the joint nearest a point along one
      const side = Math.floor(R() * 4), t = 0.1 + R() * 0.8;
      let [X, Y] = side === 0 ? [aW * t, 4] : side === 1 ? [aW * t, aF - 4] : side === 2 ? [4, aF * t] : [aW - 4, aF * t];
      X = Math.round(X); Y = Math.round(Y);
      for (let s = 0; s < 40 && !jointAt(q, X, Y); s++) side < 2 ? (Y += side ? -1 : 1) : (X += side === 2 ? 1 : -1);
      const lim = far * (0.6 + R() * 0.7), queue = [[X, Y, 0]];
      while (queue.length) {
        const [x, y, d] = queue.shift(), key = y * 4096 + x;
        if ((seen.get(key) ?? 1e9) <= d || d > lim || !ok(x, y) || !jointAt(q, x, y)) continue;
        seen.set(key, d);
        const f = d / lim;
        put(x, y, rot[f < 0.5 ? 0 : f < 0.8 ? 1 : 2]);
        // the stones beside it take a little of it
        for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!jointAt(q, x + i, y + j) && bayer(x + i, y + j) < (1 - f) * 0.55) put(x + i, y + j, stain);
        let ways = 0;
        for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (jointAt(q, x + i, y + j)) { ways++; queue.push([x + i, y + j, d + 1 + (R() < 0.04 ? 6 : 0)]); }
        if (ways >= 3 && f < 0.85 && R() < 0.35) { put(x, y, bead[0]); if (R() < 0.4) put(x, y - 1, bead[1]); if (live) r.veins.push({ x: q.x + x / ART_S, y: q.y + y / ART_S / TILT, d }); }
      }
    }
  });
}

// grove: where its greatsword has been: the scratch of the point dragged behind it, sets of cuts where it swung, and
// blood where the cuts found someone. More and deeper each floor: lv 0, 1, 2.
function gouges(K, q, A, lv, r) {
  const R = seeded(q.i * 37 + r.n * 11), F = A.floor.map(PK), BL = ['#3a0610', '#7a1420', '#a8242a', '#c83a30'].map(PK), sd = R() * 99;
  paintPlace(K, q, (put, floor, at) => {
    // one cut, from (X, Y) along a for len art pixels, w wide in the middle; thin at both ends, a lit lip under it
    const cut = (X, Y, a, len, w, bend = 0) => {
      for (let d = 0; d < len; d++) {
        a += bend; X += Math.cos(a); Y += Math.sin(a) * 0.62;
        if (!floor(X / ART_S, Y / ART_S / TILT, 6)) return [X, Y];
        const k = Math.sin(Math.PI * d / len), ww = w * k;
        put(X, Y, k > 0.3 ? F[0] : F[1]); put(X, Y + 1, k > 0.25 ? F[5] : F[4]);
        if (ww > 0.9) { put(X, Y - 1, F[0]); put(X, Y + 2, F[4]); }
        if (ww > 1.6) { put(X, Y - 2, F[1]); put(X + Math.cos(a) * 0.5, Y + 2, F[5]); }
      }
      return [X, Y];
    };
    // blood: a spray of drops thrown on from where it hit, long ones further out; on the last floor, a smear too
    const blood = (X, Y, a, n, smear) => {
      for (let i = 0; i < n; i++) {
        const d = 2 + R() * 22 * (1 + i / n), s = (R() - 0.5) * 0.9, x = X + Math.cos(a + s) * d, y = Y + Math.sin(a + s) * d * 0.62, big = R() < 0.25;
        if (!floor(x / ART_S, y / ART_S / TILT, 6)) continue;
        put(x, y, BL[big ? 1 : 2]); if (big) { put(x + 1, y, BL[1]); put(x, y + 1, BL[0]); }
        if (d > 14) put(x - Math.cos(a), y - Math.sin(a) * 0.62, BL[1]);
      }
      if (smear) for (let d = 0, x = X, y = Y, b = a + Math.PI + (R() - 0.5); d < 18 + R() * 20; d++) { b += (R() - 0.5) * 0.2; x += Math.cos(b); y += Math.sin(b) * 0.62; if (floor(x / ART_S, y / ART_S / TILT, 6)) { put(x, y, BL[d % 5 ? 1 : 0]); if (d % 3) put(x, y + 1, BL[0]); } }
    };
    // the point dragged behind it: one long line wandering across the place, skipping where the blade bounced
    for (let k = 0; k < [1, 1, 2][lv]; k++) {
      const side = Math.floor(R() * 4), t = 0.2 + R() * 0.6;
      let [x, y] = side === 0 ? [q.W * t, 40] : side === 1 ? [q.W * t, q.H - 40] : side === 2 ? [40, q.H * t] : [q.W - 40, q.H * t];
      let [X, Y] = at(x, y), a = [Math.PI / 2, -Math.PI / 2, 0, Math.PI][side] + (R() - 0.5) * 0.6;
      const len = (q.W + q.H) * ART_S * (0.25 + 0.2 * lv);
      for (let d = 0; d < len; d++) {
        a += (vnoise(d, k * 50, 60, sd) - 0.5) * 0.06;
        X += Math.cos(a); Y += Math.sin(a) * 0.62;
        if (!floor(X / ART_S, Y / ART_S / TILT, 10)) break;
        if (vnoise(d, k, 14, sd + 3) < 0.28) continue;   // (it bounced)
        put(X, Y, F[0]); put(X, Y + 1, F[lv ? 5 : 4]);
        if (lv === 2 && vnoise(d, k, 9, sd + 4) > 0.7) put(X + Math.sin(a), Y - 1, F[0]);
      }
    }
    // where it swung: sets of one to three cuts side by side, longer and deeper each floor; on the last floor some cross
    for (const [x, y] of spread(R, [2, 3, 5][lv], 280, (x, y) => floor(x, y, 60), q)) {
      const [X, Y] = at(x, y), a = R() * TAU, many = lv === 0 ? 1 : 1 + Math.floor(R() * (lv + 1)), len = (16 + R() * 14) * (1 + lv * 0.8), w = 0.8 + lv * 0.7;
      let end = null;
      for (let i = 0; i < many; i++) {
        const off = (i - (many - 1) / 2) * (4 + lv), ox = -Math.sin(a) * off, oy = Math.cos(a) * off * 0.62;
        end = cut(X + ox - Math.cos(a) * len / 2, Y + oy - Math.sin(a) * len * 0.31, a, len * (0.8 + R() * 0.3), w, (R() - 0.5) * 0.01);
      }
      if (lv === 2 && R() < 0.4) cut(X - Math.cos(a + 1.3) * len / 2, Y - Math.sin(a + 1.3) * len * 0.31, a + 1.3, len * 0.9, w);
      if (lv && R() < (lv === 1 ? 0.35 : 0.7)) blood(end[0], end[1], a, lv === 1 ? 8 : 18, lv === 2 && R() < 0.6);
    }
  });
}
// grove: a shed skin, a pale strip with its scales in a diamond net, lying against a wall or in a corner (where it would
// have rubbed it off); size grows each floor
function skins(K, q, A, n, size, r, torn) {
  const R = seeded(q.i * 41 + 7 + r.n), S = ['#4c4a36', '#7a7656', '#a8a27e', '#d4cea6'].map(PK);
  const edge = (x, y) => Math.min(x, q.W - x, y, q.H - y);
  paintPlace(K, q, (put, floor, at) => {
    for (const [x0, y0] of spread(R, n, 420, (x, y) => floor(x, y, 50) && edge(x, y) < 200, q)) {
      // lying along the nearest wall
      const e = [x0, q.W - x0, y0, q.H - y0], side = e.indexOf(Math.min(...e)), along = side < 2 ? Math.PI / 2 : 0;
      const [X0, Y0] = at(x0, y0), len = (24 + R() * 30) * size, wd = (3 + R() * 2) * size, bend = (R() - 0.5) * 0.06;
      let a = along + (R() < 0.5 ? 0 : Math.PI) + (R() - 0.5) * 0.5, X = X0, Y = Y0;
      for (let d = 0; d < len; d++) {
        a += bend + Math.sin(d * 0.08) * 0.02; X += Math.cos(a); Y += Math.sin(a) * TILT;
        const wi = wd * Math.sin(Math.min(1, d / len * 1.15) * Math.PI) + 0.6, nx = -Math.sin(a) * TILT, ny = Math.cos(a);
        for (let u = -wi; u <= wi; u += 0.7) {
          const px = X + nx * u, py = Y + ny * u, ee = Math.abs(u) / wi, net = modp(d + u * 1.4, 4) < 0.9 || modp(d - u * 1.4, 4) < 0.9;
          if (!floor(px / ART_S, py / ART_S / TILT, 4) || bayer(Math.round(px), Math.round(py)) > 0.8) continue;
          if (torn && vnoise(d, u * 3, 7, x0) < 0.3) continue;   // (torn: ragged holes through it)
          put(px, py, ee > 0.85 ? S[0] : net ? S[1] : ee < 0.4 ? S[3] : S[2]);
        }
      }
    }
  });
}

// ---------------------------------------------------------------- loose petals (garden floors)

// The petals lying loose in the drifts, and how the air moves them. Walking past leaves them be. Running stirs the ones
// by his feet: they skitter along the floor after him and tumble to a stop. A dash (or anything as fast) tears the air:
// the petals in its path are lifted into a rolling wake behind it, carried along and turned over, and drift back down
// slowly, rocking from side to side as they fall.
// per: how many to a square ground unit (times the floor's share of her garden).
const PETAL = {
  per: 0.0025, cell: 160,
  stir: 220, run: { near: 34, drag: 0.28, out: 70, hop: 0.25 }, slide: 7,
  tear: 700, dash: { near: 74, drag: 0.5, out: 60, roll: 150, up: [70, 190] },
  air: 1.5, grav: 230, fall: 42, rock: 34,
};
const Petals = {
  make(r, k) {
    const list = [], grid = new Map(), R = seeded(r.n * 97 + 5), sd = R() * 99;
    for (const q of r.places) {
      const n = Math.round(q.W * q.H * PETAL.per * k);
      for (let t = 0, got = 0; t < n * 6 && got < n; t++) {
        const x = q.x + 30 + R() * (q.W - 60), y = q.y + 30 + R() * (q.H - 60);
        // in drifts, all blown the same way (as the painted ones are)
        const u = x * 0.94 + y * 0.5, v = y * 1.7 - x * 0.42, d = vnoise(u, v, 300, sd) * 0.65 + vnoise(u, v, 70, sd + 1) * 0.35;
        if (R() > clamp((d - 0.35) * 2.6, 0, 1) ** 1.5 || Blocks.at(x, y, 14)) continue;
        const p = { x, y, z: 0, vx: 0, vy: 0, vz: 0, c: Math.floor(R() * 3), s: R() * TAU, up: false };
        this.put(grid, p); list.push(p); got++;
      }
    }
    return { list, grid, air: [], cols: ROOM_ART.blossom.petals.map(PK) };
  },
  key: (x, y) => Math.floor(x / PETAL.cell) * 65536 + Math.floor(y / PETAL.cell),
  put(grid, p) { p.k = this.key(p.x, p.y); let c = grid.get(p.k); if (!c) grid.set(p.k, (c = [])); c.push(p); },
  step(dt, r) {
    const P = r.petals, C = PETAL;
    for (const e of [G.player, ...G.allies, ...G.enemies]) {
      if (!e || e.hidden) continue;
      const vx = (e.x - (e._pfx === undefined ? e.x : e._pfx)) / dt, vy = (e.y - (e._pfy === undefined ? e.y : e._pfy)) / dt, sp = Math.hypot(vx, vy);
      e._pfx = e.x; e._pfy = e.y;
      if (e.dead || sp < C.stir || sp > 5000 || (e.z || 0) > 40) continue;
      const fast = sp >= C.tear, M = fast ? C.dash : C.run, rad = (e.r || 20) * 0.6 + M.near, ux = vx / sp, uy = vy / sp;
      for (let cx = Math.floor((e.x - rad) / C.cell); cx <= Math.floor((e.x + rad) / C.cell); cx++) for (let cy = Math.floor((e.y - rad) / C.cell); cy <= Math.floor((e.y + rad) / C.cell); cy++) {
        const c = P.grid.get(cx * 65536 + cy);
        if (c) for (const p of c) {
          const dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy);
          if (d > rad || p.z > 30) continue;
          const f = 1 - d / rad, h = hash2(p.s * 97, 7, 1), side = dx * uy - dy * ux > 0 ? 1 : -1, ox = d > 0.1 ? dx / d : 0, oy = d > 0.1 ? dy / d : 0;
          if (fast) {
            // lifted into the wake: carried along behind, rolled out to its side, thrown up
            p.vx += (vx * M.drag + ox * M.out + uy * side * M.roll) * f * (0.6 + 0.8 * h);
            p.vy += (vy * M.drag + oy * M.out - ux * side * M.roll) * f * (0.6 + 0.8 * h);
            p.vz = Math.max(p.vz, lerp(M.up[0], M.up[1], h) * f);
          } else {
            // pushed along the floor after his feet; a few hop
            p.vx += (vx * M.drag + ox * M.out) * f * (0.5 + h);
            p.vy += (vy * M.drag + oy * M.out) * f * (0.5 + h);
            if (h < M.hop) p.vz = Math.max(p.vz, 25 + 30 * h);
          }
          if (!p.up) { p.up = true; P.air.push(p); }
        }
      }
    }
    const air = Math.exp(-C.air * dt), slide = Math.exp(-C.slide * dt);
    for (const p of P.air) {
      if (p.z > 0 || p.vz > 0) {
        // in the air: slowed by it, falling no faster than a petal falls, rocking side to side as it comes down
        p.vx *= air; p.vy *= air; p.vz = Math.max(-C.fall, p.vz - C.grav * dt);
        const rock = p.vz < 0 ? Math.sin(G.time * 4.2 + p.s * 9) * C.rock : 0;
        p.x += (p.vx + rock) * dt; p.y += (p.vy + rock * 0.3) * dt; p.z = Math.max(0, p.z + p.vz * dt);
        p.s += dt * (3 + Math.hypot(p.vx, p.vy) * 0.02);
        if (p.z <= 0 && p.vz <= 0) { p.vz = 0; p.vx *= 0.3; p.vy *= 0.3; }
      } else {
        // on the floor: sliding and tumbling to a stop
        p.vx *= slide; p.vy *= slide; p.x += p.vx * dt; p.y += p.vy * dt; p.s += dt * Math.hypot(p.vx, p.vy) * 0.05;
        if (Math.hypot(p.vx, p.vy) < 6) this.land(P, p);
      }
    }
    P.air = P.air.filter(p => p.up);
  },
  land(P, p) {
    p.z = 0; p.vx = p.vy = p.vz = 0; p.up = false;
    if (!Floor.inWalk(p.x, p.y)) { const q = G.room.places[Floor.regionAt(p.x, p.y)]; if (q) { p.x = clamp(p.x, q.x + 20, q.x + q.W - 20); p.y = clamp(p.y, q.y + 20, q.y + q.H - 20); } }
    const k = this.key(p.x, p.y);
    if (k !== p.k) { const c = P.grid.get(p.k); c.splice(c.indexOf(p), 1); this.put(P.grid, p); }
  },
  // the ones lying on the floor, near the camera (under everyone); and those in the air (over them)
  drawFloor(g, r) {
    const P = r.petals, v = FloorArt.view(40), L = PixLayer.begin(g), C = P.cols;
    for (let cx = Math.floor(v.x0 / PETAL.cell); cx <= Math.floor(v.x1 / PETAL.cell); cx++) for (let cy = Math.floor(v.y0 / TILT / PETAL.cell); cy <= Math.floor(v.y1 / TILT / PETAL.cell); cy++) {
      const c = P.grid.get(cx * 65536 + cy);
      if (c) for (const p of c) if (!p.up || p.z <= 0) this.dot(L, p, C, 0);
    }
    L.end();
  },
  drawAir(g, r) {
    const P = r.petals;
    if (!P.air.some(p => p.z > 0)) return;
    const L = PixLayer.begin(g);
    for (const p of P.air) if (p.z > 0) this.dot(L, p, P.cols, 1);
    L.end();
  },
  dot(L, p, C, air) {
    const X = Math.round(p.x * ART_S), Y = Math.round(scrY(p.x, p.y, p.z) * ART_S), a = C[p.c], b = C[(p.c + 1) % 3];
    const k = air ? Math.floor(p.s * 3) % 3 : Math.floor(p.s) % 3;
    if (k === 0) { L.row(X, Y, 2, a); L.dot(X + 1, Y + 1, C[3]); } else if (k === 1) { L.dot(X, Y, a); L.dot(X, Y + 1, b); } else { L.row(X, Y, 2, b); L.dot(X, Y - 1, a); }
  },
};

'use strict';
// Dungeon floors (docs/plan/06-dungeons.md, step 1). One generated floor of the kennel takes the place of its road
// of rooms: places joined by passages, all one scene. He explores it, wakes packs, breaks anchors, and finds the
// portal to the boss. The map comes from world/dungeon-gen.js and is painted by pixel/floor-art.js.
//
// While an anchor's goal runs, the floor borrows that anchor's settings (G.room.def, G.room.box), so the goals and
// waves in world/goals.js and world/horde.js run unchanged inside its place, with its ways out shut.
// ?road brings back the old road of rooms.

const FLOOR = {
  which: 2,          // the kennel's third floor: its own shape, and a portal that goes to the boss
  xp: 425,           // what the old road paid, for now
  anchors: 0.75,     // of the pay: the anchors he needs share this, and an extra one pays half of one of theirs
  packs: 0.25,       // and every pack shares this
  pact: 0.1,         // bleeding at the fire
  wake: 140,         // a pack wakes once he is this far into its place (or this close to it, through a doorway: near)
  near: 520,
  far: 1400,         // a shadow further than this from him comes up beside him
  mixes: 3,          // which of the old road's rooms the packs and fights take their enemies from (ROOMS[1..3])
};
const floorOn = () => !/[?&]road\b/.test(location.search) && G.gate === 'kennel' && !G.trial && !G.exam && !G.lab;

const Floor = {
  // ---------------------------------------------------------------- making one

  start(seed = (Math.random() * 1e9) | 0) {
    const m = Dungeon.make('kennel', seed, LAYOUTS, FLOOR.which);
    if (!m) { enterRoom(0); return; }
    const places = m.places.map(q => ({ ...q, blocks: q.lay.blocks.map(b => ({ ...b, x: b.x + q.x, y: b.y + q.y })), known: false, seen: false, packs: [] }));
    const ways = m.ways.filter(w => !w.cut).map((w, k) => ({ ...w, k, seen: false }));
    // (the first doorway of each passage is always the one into its first place)
    const onEdge = (q, [x, y]) => (x >= q.x && x <= q.x + q.W && (y === q.y || y === q.y + q.H)) || (y >= q.y && y <= q.y + q.H && (x === q.x || x === q.x + q.W));
    for (const w of ways) if (!onEdge(places[w.a], w.doors[0])) { w.doors = [...w.doors].reverse(); w.floor = [...w.floor].reverse(); }
    const r = G.room = {
      floor: m, i: 0, W: m.W, H: m.H, def: { xp: Math.round(FLOOR.xp * FLOOR.pact) }, wave: -1, cleared: true, portal: null,
      places, ways, blocks: places.flatMap(q => q.blocks), things: [], threads: [], shut: new Set(), locked: new Set(), active: null, broken: 0, need: m.G.need,
      fire: null, firePots: 3, owed: {},
    };
    this.rects(r);
    // the anchors: a dark splinter of the gate in the middle of each, quiet until he strikes it
    const each = FLOOR.xp * FLOOR.anchors / r.need;
    r.anchors = places.filter(q => q.job === 'anchor').map((q, n) => {
      const a = new Anchor(q, n, each);
      r.things.push(a);
      return a;
    });
    // packs in the halls, and in the two rooms that will hold rewards later
    // (his first time through, they come from the upper kennels: the old road's first two rooms)
    const first = !G.save.clears, mixes = (first ? ROOMS.slice(0, 2) : ROOMS.slice(1, 1 + FLOOR.mixes)).flatMap(d => d.mixes);
    for (const q of places) {
      if (!['hall', 'memory', 'find'].includes(q.job)) continue;
      const n = q.job === 'hall' ? 2 : 1;
      for (let k = 0; k < n; k++) {
        const wave = pick(pick(mixes)), types = wave.flatMap(([t, c]) => Array(isHorde(t) ? c * 2 : c).fill(t)), at = this.clearSpot(q, k ? 0.25 : 0.6);
        q.packs.push({ place: q.i, x: at.x, y: at.y, left: types, members: [], awake: false });
      }
    }
    r.packs = places.flatMap(q => q.packs);
    r.packWeight = r.packs.reduce((s, k) => s + k.left.reduce((a, t) => a + mobDef(t).xp, 0), 0) || 1;
    // the portal, in the middle of its dais
    const P = places[m.portal];
    r.gate = { x: P.cx, y: P.cy - 60, place: P.i };
    const E = places[m.start];
    r.start = { x: E.cx, y: E.y + E.H - 170 };
    FloorArt.build(r);
    this.enter(r.start, true);
  },

  // He comes in at (at), with everything not his cleared away.
  enter(at, first) {
    const r = G.room, p = G.player;
    G.enemies = []; G.allies = []; G.projectiles = []; G.hazards = []; G.corpses = [];
    G.decoys = []; G.phantoms = []; G.pools = []; G.wheel = null; G.fKey = null;
    if (first) G.souls = [];
    Grave.clear();
    G.tokens = 0; G.boss = null; G.hitstop = 0; G.slowT = 0; G.lockInput = false; G.impact = null;
    FX.clear(); Stage.reset();
    p.place(at.x, at.y, -Math.PI / 2);
    p.px = p.x; p.py = p.y;
    Cam.snap(scrX(p.x, p.y), scrY(p.x, p.y, 45));
    G.fade = 1;
    G.save.shadows.filter(s => s.deployed).forEach((s, k) => {
      const side = k % 2 ? 1 : -1, q = { x: p.x + side * (80 + Math.floor(k / 2) * 70), y: p.y + 30, r: 30 };
      keepInRoom(q);
      spawnWolf(s.type, q.x, q.y, 'ally', s.grade, s);
    });
    Sfx.intensity(false);
    this.look(true);
  },

  // A clear point in a place, at about (k) of the way down it
  clearSpot(q, k) {
    for (let t = 0; t < 300; t++) {
      const x = q.x + 160 + Math.random() * (q.W - 320), y = q.y + 140 + (t < 100 ? q.H * k - 140 + (Math.random() - 0.5) * 300 : Math.random() * (q.H - 280));
      if (y > q.y + 120 && y < q.y + q.H - 120 && !Blocks.at(x, y, 70, q.blocks)) return { x, y };
    }
    return { x: q.cx, y: q.cy };
  },

  // ---------------------------------------------------------------- walls

  // The floor he can stand on: each place, and each piece of passage. A side of a passage that opens into a place
  // reaches a little way into it, so that the two meet whatever size the body is.
  rects(r) {
    const out = [];
    for (const q of r.places) out.push({ x: q.x, y: q.y, w: q.W, h: q.H, place: q.i });
    for (const w of r.ways) for (const f of w.floor) {
      const on = (dx, dy) => w.doors.some(([x, y]) => (dx === null || x === dx) && (dy === null || y === dy) && x >= f.x && x <= f.x + f.w && y >= f.y && y <= f.y + f.h);
      out.push({ x: f.x, y: f.y, w: f.w, h: f.h, way: w.k, l: on(f.x, null), r: on(f.x + f.w, null), t: on(null, f.y), b: on(null, f.y + f.h) });
    }
    r.rects = out;
  },
  box(q, m) {
    const o = m + 24;
    return [q.x + (q.l ? -o : m), q.x + q.w - (q.r ? -o : m), q.y + (q.t ? -o : m + (q.place !== undefined ? 10 : 0)), q.y + q.h - (q.b ? -o : m)];
  },
  open(q) { return q.way === undefined || !G.room.shut.has(q.way); },
  // Moves e back onto the floor, m in from its edges.
  keep(e, m) {
    let bx = e.x, by = e.y, bd = 1e18;
    for (const q of G.room.rects) {
      if (!this.open(q)) continue;
      const [x0, x1, y0, y1] = this.box(q, m);
      if (x0 > x1 || y0 > y1) continue;
      const cx = clamp(e.x, x0, x1), cy = clamp(e.y, y0, y1), d = (cx - e.x) ** 2 + (cy - e.y) ** 2;
      if (d === 0) return;
      if (d < bd) { bd = d; bx = cx; by = cy; }
    }
    e.x = bx; e.y = by;
  },
  inWalk(x, y, m = 0) {
    for (const q of G.room.rects) {
      if (!this.open(q)) continue;
      const [x0, x1, y0, y1] = this.box(q, m);
      if (x >= x0 && x <= x1 && y >= y0 && y <= y1) return true;
    }
    return false;
  },
  lineIn(a, b, m) {
    const n = Math.ceil(dist(a, b) / 30);
    for (let i = 1; i <= n; i++) if (!this.inWalk(lerp(a.x, b.x, i / n), lerp(a.y, b.y, i / n), m)) return false;
    return true;
  },

  // ---------------------------------------------------------------- the way round

  // Which place (or passage) a point is in: a key, places first and then passages
  regionAt(x, y) {
    const r = G.room, n = r.places.length;
    for (const q of r.places) if (x >= q.x && x <= q.x + q.W && y >= q.y && y <= q.y + q.H) return q.i;
    for (const w of r.ways) for (const f of w.floor) if (x >= f.x && x <= f.x + f.w && y >= f.y && y <= f.y + f.h) return n + w.k;
    let best = 0, bd = 1e18;
    for (const q of r.rects) { const d = (clamp(x, q.x, q.x + q.w) - x) ** 2 + (clamp(y, q.y, q.y + q.h) - y) ** 2; if (d < bd) { bd = d; best = q.place !== undefined ? q.place : n + q.way; } }
    return best;
  },
  path(a, b) {
    const r = G.room, n = r.places.length, prev = { [a]: -1 }, q = [a];
    while (q.length) {
      const c = q.shift();
      if (c === b) break;
      const next = c < n ? r.ways.filter(w => (w.a === c || w.b === c) && !r.shut.has(w.k)).map(w => n + w.k) : [r.ways[c - n].a, r.ways[c - n].b];
      for (const d of next) if (prev[d] === undefined) { prev[d] = c; q.push(d); }
    }
    if (prev[b] === undefined) return null;
    const out = [];
    for (let c = b; c !== -1; c = prev[c]) out.unshift(c);
    return out;
  },
  // A point k into the passage from its door i (k < 0: into the place beyond it)
  doorPoint(w, i, k) {
    const [x, y] = w.doors[i], [ox, oy] = w.doors[1 - i];
    return w.dir === 'v' ? { x, y: y + Math.sign(oy - y) * k } : { x: x + Math.sign(ox - x) * k, y };
  },
  way(e, goal) {
    if (e.navGoal === goal && e.navRoom === G.room && G.simTime < e.navT) return e.navTo;
    e.navGoal = goal; e.navRoom = G.room; e.navT = G.simTime + Nav.every;
    return (e.navTo = this.route(e, goal));
  },
  route(e, goal) {
    const r = G.room, n = r.places.length, c = Math.min(e.r || 20, 40) * 0.6;
    if (this.lineIn(e, goal, c) && Blocks.clear(e, goal, 6)) return null;
    const A = this.regionAt(e.x, e.y), B = this.regionAt(goal.x, goal.y);
    if (A === B) return A < n ? this.inPlace(r.places[A], e, goal) : this.inWay(r.ways[A - n], e, goal);
    const P = this.path(A, B);
    if (!P || P.length < 2) return null;
    if (A < n) {
      const w = r.ways[P[1] - n], aim = this.doorPoint(w, w.a === A ? 0 : 1, 60);
      return this.lineIn(e, aim, c) && Blocks.clear(e, aim, 6) ? aim : this.inPlace(r.places[A], e, aim) || aim;
    }
    const w = r.ways[A - n], i = w.a === P[1] ? 0 : 1;
    return this.inWay(w, e, this.doorPoint(w, i, -90), i);
  },
  // In a passage: straight, unless it has two corners to go round
  inWay(w, e, aim, toward) {
    if (w.dir !== 'z' || this.lineIn(e, aim, 10)) return aim;
    const f = w.floor[1], mid = f.x + f.w / 2, c1 = { x: mid, y: w.doors[0][1] }, c2 = { x: mid, y: w.doors[1][1] };
    const inF = q => e.x >= q.x && e.x <= q.x + q.w && e.y >= q.y && e.y <= q.y + q.h;
    const seg = inF(f) ? 1 : inF(w.floor[0]) ? 0 : 2;
    if (toward === undefined) toward = dist(aim, c2) < dist(aim, c1) ? 1 : 0;
    return toward ? [c1, c2, aim][seg] : [aim, c1, c2][seg];
  },
  // In a place: round what stands in it, as Nav does in a room
  inPlace(q, e, goal) {
    if (!q.blocks.length || Blocks.clear(e, goal, 6, q.blocks)) return null;
    if (!q.nav) {
      const nodes = [], o = Nav.off, add = (x, y) => { if (x > q.x + 40 && y > q.y + 50 && x < q.x + q.W - 40 && y < q.y + q.H - 40 && !Blocks.at(x, y, Nav.room, q.blocks)) nodes.push({ x, y }); };
      for (const b of q.blocks) {
        if (b.r) for (let i = 0; i < 6; i++) add(b.x + Math.cos(i * TAU / 6) * (b.r + o), b.y + Math.sin(i * TAU / 6) * (b.r + o));
        else for (const x of [b.x - o, b.x + b.w + o]) for (const y of [b.y - o, b.y + b.h + o]) add(x, y);
      }
      const k = nodes.length, D = [], next = [];
      for (let i = 0; i < k; i++) {
        D.push(new Float64Array(k).fill(1e9)); next.push(new Int16Array(k).fill(-1));
        for (let j = 0; j < k; j++) if (i === j || Blocks.clear(nodes[i], nodes[j], Nav.room - 2, q.blocks)) { D[i][j] = dist(nodes[i], nodes[j]); next[i][j] = j; }
      }
      for (let m = 0; m < k; m++) for (let i = 0; i < k; i++) for (let j = 0; j < k; j++) if (D[i][m] + D[m][j] < D[i][j] - 1e-6) { D[i][j] = D[i][m] + D[m][j]; next[i][j] = next[i][m]; }
      q.nav = { nodes, D, next };
    }
    const { nodes, D, next } = q.nav, k = nodes.length;
    const seen = p => { for (const c of [26, 14, 4, 0]) { const l = []; for (let i = 0; i < k; i++) if (Blocks.clear(p, nodes[i], c, q.blocks)) l.push(i); if (l.length) return l; } return []; };
    const from = seen(e), to = seen(goal);
    let best = 1e9, bi = -1, bj = -1;
    for (const i of from) { const a = dist(e, nodes[i]); for (const j of to) { const d = a + D[i][j] + dist(nodes[j], goal); if (d < best) { best = d; bi = i; bj = j; } } }
    if (bi < 0) return null;
    while (bi !== bj && from.includes(next[bi][bj])) bi = next[bi][bj];
    return nodes[bi];
  },

  // ---------------------------------------------------------------- each step

  logic(dt) {
    const r = G.room, p = G.player;
    if (!p.dead) {
      this.look(false);
      this.wake();
      this.lock();
      this.leash();
      this.atFire();
    }
    this.sparks(dt);
    const a = r.active;
    if (a && !p.dead) {
      const goal = r.goal;
      if (goal) goal.update(dt);
      hordeStep();
      const left = G.enemies.filter(e => !e.pack && !e.dead).length;
      if (goal && !goal.waves) { if (goal.done) this.broke(a); }
      else if (left === 0) {
        if (r.wave < r.def.waves.length - 1) { G.waveDelay -= dt; if (G.waveDelay <= 0) { nextWave(); G.waveDelay = 1; } }
        else this.broke(a);
      }
    }
    for (const t of r.threads) t.t += dt;
    if (r.portal && !G.trans && !p.dead && dist(p, r.portal) < 70) G.trans = { t: 0, to: gateNow().rooms.length - 1 };
    if (G.trans) {
      G.trans.t += dt;
      G.fade = Math.min(1, G.trans.t / 0.35);
      if (G.trans.t >= 0.4) { const to = G.trans.to; G.trans = null; enterRoom(to); }
    }
  },

  // What he has seen: the place or passage he's in, and the places at either end of a passage he walks into
  look(all) {
    const r = G.room, p = G.player, n = r.places.length, at = this.regionAt(p.x, p.y);
    if (at < n) { const q = r.places[at]; if (!q.seen) { q.seen = q.known = true; } }
    else { const w = r.ways[at - n]; w.seen = true; r.places[w.a].known = r.places[w.b].known = true; }
    if (all) for (const w of r.ways) if (w.a === at || w.b === at) w.seen = true;
    if (at < n) for (const w of r.ways) if ((w.a === at || w.b === at) && dist(p, { x: w.doors[w.a === at ? 0 : 1][0], y: w.doors[w.a === at ? 0 : 1][1] }) < 600) w.seen = true;
  },

  // Packs come up out of the floor when he's well inside their place, or close by
  wake() {
    const r = G.room, p = G.player;
    for (const k of r.packs) {
      if (k.awake || !k.left.length) continue;
      const q = r.places[k.place], inside = p.x > q.x + FLOOR.wake && p.x < q.x + q.W - FLOOR.wake && p.y > q.y + FLOOR.wake && p.y < q.y + q.H - FLOOR.wake;
      if (!inside && dist(p, k) > FLOOR.near) continue;
      k.awake = true;
      k.members = k.left.map((type, i) => {
        const a = i * 2.4, d = i ? 50 + (i % 4) * 26 : 0, s = { x: k.x + Math.cos(a) * d, y: k.y + Math.sin(a) * d, r: 30 };
        if (Blocks.at(s.x, s.y, 40)) { s.x = k.x; s.y = k.y; }
        const w = spawnWolf(type, s.x, s.y, 'foe');
        w.pack = k;
        return w;
      });
      Sfx.play('stoneOpen');
    }
  },

  // A place with enemies in it shuts round him: once he's well inside, its doorways close until everything in it is
  // dead. (An anchor's place is shut while its goal runs, whatever is in it.)
  lock() {
    const r = G.room, p = G.player, here = this.regionAt(p.x, p.y), was = r.locked.size;
    for (const i of [...r.locked]) {
      const q = r.places[i];
      if (r.active && r.active.place === i) continue;
      if (!G.enemies.some(e => !e.dead && e.team === 'foe' && !e.stone && this.inPlace2(q, e, 60))) r.locked.delete(i);
    }
    const q = r.places[here];
    if (q && !r.locked.has(here) && p.x > q.x + FLOOR.wake && p.x < q.x + q.W - FLOOR.wake && p.y > q.y + FLOOR.wake && p.y < q.y + q.H - FLOOR.wake
      && G.enemies.some(e => !e.dead && e.team === 'foe' && !e.stone && this.inPlace2(q, e, 60))) {
      r.locked.add(here);
      Sfx.play('doors'); Cam.shake(6, 0.25);
      for (const [x, y] of this.doorsOf(here)) FX.ring(x, y, 10, 150, roadNow().glow, 0.45, 6);
    }
    if (r.active) r.locked.add(r.active.place);
    r.shut.clear();
    for (const w of r.ways) if (r.locked.has(w.a) || r.locked.has(w.b)) r.shut.add(w.k);
    if (was && !r.locked.size) Sfx.play('soul');
    if (r.locked.size > was || (was && r.locked.size < was)) for (const e of [p, ...G.allies]) keepInRoom(e);
  },
  inPlace2(q, e, m) { return e.x > q.x - m && e.x < q.x + q.W + m && e.y > q.y - m && e.y < q.y + q.H + m; },
  // The doorways of a place, as [x, y]
  doorsOf(i) {
    const out = [];
    for (const w of G.room.ways) { if (w.a === i) out.push(w.doors[0]); if (w.b === i) out.push(w.doors[1]); }
    return out;
  },
  // Sparks rising off the walls of light across shut doorways
  sparks(dt) {
    const r = G.room, h = Dungeon.DOOR / 2, glow = roadNow().glow;
    for (const i of r.locked) {
      const q = r.places[i];
      for (const [x, y] of this.doorsOf(i)) {
        const across = y === q.y || y === q.y + q.H;
        for (let k = 0; k < 2; k++) if (Math.random() < dt * 9) {
          const s = rand(-h, h);
          FX.bit(across ? x + s : x, across ? y : y + s, { z: 2, vz: rand(90, 220), cols: ['#ffffff', glow, '#1a1440'] });
        }
      }
    }
  },

  // A shadow left far behind sinks into the floor and comes up beside him
  leash() {
    const p = G.player;
    for (const w of G.allies) {
      if (w.temp || w.dead || dist(w, p) < FLOOR.far) continue;
      const q = { x: p.x + rand(-70, 70), y: p.y + rand(30, 80), r: w.r };
      keepInRoom(q, 10);
      FX.ring(w.x, w.y, 10, 60 + w.r, '#7a5cff', 0.4, 5);
      w.x = w.px = q.x; w.y = w.py = q.y; w.kx = w.ky = 0;
      if (w.rig && w.rig.reset) w.rig.reset(w.x, w.y, w.ang);
      FX.ring(w.x, w.y, 10, 60 + w.r, '#7a5cff', 0.5, 5);
    }
  },

  // The fire: walking up to it lights it. He comes back here if he dies, with the potions he had now.
  atFire() {
    const r = G.room, p = G.player, q = r.places.find(c => c.job === 'camp');
    if (!q || r.fire) return;
    const camp = q.blocks.find(b => b.k === 'camp');
    if (!camp || dist(p, camp) > 260) return;
    r.fire = { x: camp.x, y: camp.y + 120 }; r.firePots = p.potions;
    for (const pool of [...G.pools]) reform(pool, false);   // and his fallen shadows come back to it
    const near = { things: [] };
    new RestGoal(near);
    for (const g of near.gifts) { g.x += q.x; g.y += q.y; r.things.push(g); }
    r.gifts = near.gifts;
    Sfx.play('gift');
    FX.ring(camp.x, camp.y, 20, 220, '#ffb03c', 0.7, 10);
  },

  // ---------------------------------------------------------------- anchors

  // A blow of his (shape) has landed somewhere: did it strike a quiet anchor?
  struck(src, shape) {
    const r = G.room;
    if (!r || !r.floor || src !== G.player || r.active || G.player.dead) return;
    const a = r.anchors.find(q => !q.on && !q.broken && Shape.hits(shape, q));
    if (a) this.wakeAnchor(a);
  },
  wakeAnchor(a) {
    const r = G.room, q = r.places[a.place], lay = q.lay, at = l => (l || []).map(([x, y, ...more]) => [x + q.x, y + q.y, ...more]);
    a.on = true; a.jolt = 1;
    a.xp = r.broken < r.need ? a.full : a.full / 2;
    r.active = a; r.base = r.def;
    const mixes = ROOMS[G.save.clears ? FLOOR.mixes : 1].mixes, spots = lay.spots ? at(lay.spots) : [[q.cx - q.W * 0.3, q.cy], [q.cx + q.W * 0.3, q.cy], [q.cx, q.y + 300]];
    r.def = { xp: a.xp, goal: a.goal, layout: q.layout, spots, plates: at(lay.plates), zones: lay.zones && lay.zones.map(([x0, y0, x1, y1]) => [x0 + q.x, y0 + q.y, x1 + q.x, y1 + q.y]), waves: GOALS[a.goal].fight ? swell(pick(mixes), false) : [] };
    r.box = { x: q.x, y: q.y, W: q.W, H: q.H };
    r.wave = -1; r.cleared = false; r.goal = null;
    setupGoal(r);
    G.waveDelay = 0.7;
    r.locked.add(q.i);
    for (const w of r.ways) if (w.a === q.i || w.b === q.i) r.shut.add(w.k);
    for (const e of [G.player, ...G.allies]) keepInRoom(e);
    Sfx.play('doors'); Sfx.intensity(true);
    Cam.shake(10, 0.4);
    FX.ring(a.x, a.y, 20, 320, roadNow().glow, 0.6, 12);
  },
  broke(a) {
    const r = G.room, road = roadNow();
    a.on = false; a.broken = true;
    endBrood();
    r.goal = null; r.def = r.base; r.box = null; r.active = null; r.cleared = true;
    r.broken++;
    Sfx.play('stoneBreak'); Sfx.play('soul'); Sfx.intensity(false);
    Cam.shake(16, 0.5);
    FX.ring(a.x, a.y, 20, 260, road.glow, 0.6, 14);
    FX.bitBurst(a.x, a.y, 50, 50, { speed: 460, up: 500, life: 0.9, cols: ['#ffffff', road.glow, '#5a5078', '#2a2440'] });
    // a thread of light toward the portal, and the places beside it on his map
    r.threads.push({ x: a.x, y: a.y, ang: Math.atan2(r.gate.y - a.y, r.gate.x - a.x), t: 0 });
    for (const w of r.ways) if (w.a === a.place || w.b === a.place) r.places[w.a === a.place ? w.b : w.a].known = true;
    if (r.broken === r.need) {
      r.portal = { x: r.gate.x, y: r.gate.y, glow: road.glow };
      Sfx.play('doors'); Sfx.play('levelup');
      FX.ring(r.gate.x, r.gate.y, 20, 400, road.glow, 0.9, 14);
    }
    writeSave();
  },

  // ---------------------------------------------------------------- pay

  // XP for what he has done. acc: what it's paid from
  pay(n, from, acc = 'anchor') {
    const o = G.room.owed;
    o[acc] = (o[acc] || 0) + n;
    const k = Math.round(o[acc]) - (o[acc + 'Paid'] || 0);
    o[acc + 'Paid'] = (o[acc + 'Paid'] || 0) + k;
    gainXp(k);
  },
  // A foe from a pack has died: its share of what the packs pay
  packXp(e) {
    if (!e.paid) { e.paid = true; this.pay(FLOOR.xp * FLOOR.packs * e.def.xp / G.room.packWeight, e, 'packs'); }
    return 0;
  },

  // ---------------------------------------------------------------- dying

  // He gets up at the last fire he lit, or where he came in, on the same floor. What is broken stays broken;
  // what is still alive goes back to its place, healed.
  rise() {
    const r = G.room, a = r.active;
    if (a) {
      for (const e of G.enemies) if (!e.pack) e.dead = true;
      if (r.goal && r.goal.plates) r.things = r.things.filter(t => !t.plate);
      a.on = false;
      r.goal = null; r.def = r.base; r.box = null; r.active = null; r.cleared = true;
    }
    r.locked.clear(); r.shut.clear();
    for (const k of r.packs) if (k.awake) { k.left = k.members.filter(w => !w.dead).map(w => w.type); k.awake = false; k.members = []; }
    const keep = G.player;
    G.player = new Player();
    G.player.potions = r.fire ? r.firePots : 3;
    G.sub = 'play';
    this.enter(r.fire || r.start, false);
    G.player.hurtFlash = 0;
    if (keep) Sfx.play('soul');
  },

  // ---------------------------------------------------------------- on screen

  // Words and signs that belong to things in the world (inside withCam, after uiStart)
  words() {
    const r = G.room, p = G.player;
    // above each doorway, what lies beyond it
    for (const w of r.ways) for (const i of [0, 1]) {
      const here = i ? w.b : w.a, there = r.places[i ? w.a : w.b], [x, y] = w.doors[i];
      const q = r.places[here], side = y === q.y ? 'n' : y === q.y + q.H ? 's' : x === q.x ? 'w' : 'e';
      if (Math.abs(x - p.x) > 1100 || Math.abs(y - p.y) > 1000) continue;
      const icon = this.iconOf(there), sx = side === 'w' ? x + 90 : side === 'e' ? x - 90 : x, sy = side === 'n' ? y + 40 : side === 's' ? y - 60 : y - 30, z = side === 'n' ? 150 : 110;
      const X = scrX(sx, sy), Y = scrY(sx, sy, z);
      if (icon) stamp(iconArt(icon, there.job === 'anchor' && this.anchorOf(there).broken), X - 9, Y - 9);
      else diamond(X, Y, 4, '#6a7ca8', '#04050f', there.seen ? 1 : 0, '#1a2444');
    }
    // over a quiet anchor, its goal
    for (const a of r.anchors) if (!a.on && !a.broken && dist(p, a) < 900) {
      stamp(iconArt(GOALS[a.goal].icon), scrX(a.x, a.y) - 9, scrY(a.x, a.y, 150) - 9);
      if (dist(p, a) < 320) { txt(GOALS[a.goal].name, scrX(a.x, a.y), scrY(a.x, a.y, 120), 12, '#ffffff', 'center', 700, 2, 'line'); txt('STRIKE IT TO BEGIN', scrX(a.x, a.y), scrY(a.x, a.y, 104), 10, '#b8ccec', 'center', 600, 1, 'line'); }
    }
    // the shut portal: a dark mark for each anchor still needed
    if (!r.portal && dist(p, r.gate) < 1000) for (let i = 0; i < r.need; i++) diamond(scrX(r.gate.x, r.gate.y) + (i - (r.need - 1) / 2) * 22, scrY(r.gate.x, r.gate.y, 150), 6, roadNow().glow, '#04050f', i < r.broken ? 1 : 0, '#1a2444');
  },
  anchorOf(q) { return G.room.anchors.find(a => a.place === q.i); },
  iconOf(q) {
    if (q.job === 'anchor') return GOALS[this.anchorOf(q).goal].icon;
    return { camp: 'gRest', portal: 'gPortal' }[q.job] || null;
  },

  hud() {
    const r = G.room, p = G.player, kb = G.keysBox;
    // anchors left, as marks under the gate's name
    for (let i = 0; i < r.need; i++) diamond(34 + i * 20, 76, 6, roadNow().glow, '#04050f', i < r.broken ? 1 : 0, '#1a2444');
    // the portal's direction, once the first thread is lit
    if (r.threads.length && !r.active) goalPointer(r.gate, 'gPortal');
    this.map(VW - 24 - 230, kb ? kb.y + kb.h + 10 : 22, 230, 176);
  },

  // The small map: only where he's been and what he has seen, tilted like the floor
  map(x, y, w, h) {
    const r = G.room, p = G.player, k = Math.min((w - 16) / r.W, (h - 16) / (r.H * TILT)), ox = x + (w - r.W * k) / 2, oy = y + (h - r.H * TILT * k) / 2;
    const X = v => Math.round(ox + v * k), Y = v => Math.round(oy + v * TILT * k);
    slab(x, y, w, h);
    for (const w2 of r.ways) if (w2.seen) for (const f of w2.floor) box(X(f.x), Y(f.y), Math.max(2, X(f.x + f.w) - X(f.x)), Math.max(2, Y(f.y + f.h) - Y(f.y)), '#3a4a70');
    for (const q of r.places) {
      if (!q.known) continue;
      const a = X(q.x), b = Y(q.y), c = X(q.x + q.W) - a, d = Y(q.y + q.H) - b;
      box(a, b, c, d, q.seen ? '#5a6c98' : '#202a44');
      if (!q.seen) { box(a, b, c, 1, '#5a6c98'); box(a, b + d - 1, c, 1, '#5a6c98'); box(a, b, 1, d, '#5a6c98'); box(a + c - 1, b, 1, d, '#5a6c98'); }
    }
    for (const a of r.anchors) if (r.places[a.place].known && !a.broken) diamond(X(a.x), Y(a.y), 4, a.on ? '#ffffff' : roadNow().glow);
    if (r.fire) diamond(X(r.fire.x), Y(r.fire.y - 120), 3, '#ffb03c');
    if (r.places[r.gate.place].known) diamond(X(r.gate.x), Y(r.gate.y), 5, r.portal ? roadNow().glow : '#4a5478', '#04050f', r.portal ? 1 : 0, '#1a2444');
    for (const s of G.souls) diamond(X(s.x), Y(s.y), 2, '#b49cff');
    const blink = Math.floor(G.time * 3) % 2;
    box(X(p.x) - 2, Y(p.y) - 2, 4, 4, blink ? '#ffffff' : '#cfe2ff');
  },
};

// ---------------------------------------------------------------- the anchor

// A great splinter of the gate. Nothing happens until he strikes it; then its place shuts and its goal begins, and
// when the goal is done, it breaks.
class Anchor {
  constructor(q, n, full) {
    const at = Floor.clearSpot(q, 0.45);
    Object.assign(this, { place: q.i, n, goal: q.goal, full, xp: full, x: q.cx, y: q.cy, z: 0, r: 46, thing: true, on: false, broken: false, jolt: 0, t: 0 });
    if (Blocks.at(this.x, this.y, 80, q.blocks)) { this.x = at.x; this.y = at.y; }
  }
  update(dt) {
    this.t += dt; this.jolt = Math.max(0, this.jolt - dt * 3);
    if (this.broken) return;
    // nothing walks through it
    for (const e of [G.player, ...G.allies, ...G.enemies]) {
      if (!e || e.dead || e.aloft || (e.z || 0) > 20) continue;
      const d = dist(e, this), min = this.r + e.r * 0.6;
      if (d < min && d > 0.01) { e.x = this.x + (e.x - this.x) / d * min; e.y = this.y + (e.y - this.y) / d * min; }
    }
  }
  draw(ctx) {
    const glow = roadNow().glow, li = this.lit && this.lit.light, stage = this.broken ? 4 : this.on ? 1 : 0;
    const st = gatestoneArt(glow, stage, this.on ? 3 : Math.floor(this.t * 2) % 4 === 0 ? 1 : 0, false, 7 + this.n);
    const x = scrX(this.x, this.y) + (this.jolt > 0.2 ? Math.round(Math.sin(this.t * 90)) * 2 : 0);
    if (!this.broken) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow2(ctx, this); ctx.restore(); }
    sprDraw(ctx, st, x, scrY(this.x, this.y), li ? { shade: li.shade * 0.7, rimL: li.L, rimR: li.R } : {});
  }
}
function glow2(ctx, a) { glow(ctx, scrX(a.x, a.y), scrY(a.x, a.y, 50), a.on ? 170 : 110, roadNow().glow, a.on ? 0.35 : 0.18 + Math.sin(a.t * 2) * 0.05); }

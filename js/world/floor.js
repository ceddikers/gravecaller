'use strict';
// Dungeon floors (docs/plan/06-dungeons.md, step 1). One generated floor of the kennel takes the place of its road
// of rooms: places joined by passages, all one scene. He explores it, wakes packs, breaks anchors, and finds the
// portal to the boss. The map comes from world/dungeon-gen.js and is painted by pixel/floor-art.js.
//
// While an anchor's goal runs, the floor borrows that anchor's settings (G.room.def, G.room.box), so the goals and
// waves in world/goals.js and world/horde.js run unchanged inside its place, with its ways out shut.
// ?road brings back the old road of rooms.

const FLOOR = {
  times: 2,          // a whole run pays this many times what the gate's old road did
  share: [0.25, 0.3, 0.45],   // and each floor this share of it
  anchors: 0.75,     // of a floor's pay: the anchors he needs share this, and an extra one pays half of one of theirs
  packs: 0.25,       // and every pack shares this
  pact: 0.1,         // bleeding at the fire
  wake: 140,         // a pack wakes once he is this far into its place (or this close to it, through a doorway: near)
  near: 520,
  far: 1400,         // a shadow further than this from him comes up beside him
};
// Every gate the generator knows has its floors (?road brings back the old road of rooms)
const floorOn = () => !/[?&]road\b/.test(location.search) && typeof Dungeon !== 'undefined' && !!Dungeon.GATES[G.gate] && !G.trial && !G.exam && !G.lab;
// Once a gate's boss is beaten, a run of it can start on its third floor (the box over ENTER GATE; kept with the settings).
// It pays what floor 3 pays, and no more.
const deepOpen = (s, id) => !/[?&]road\b/.test(location.search) && typeof Dungeon !== 'undefined' && !!Dungeon.GATES[id] && BOSSES[GATES[id].boss].record(s).clears > 0;
const deepStart = () => !!G.settings.deep && deepOpen(G.save, G.gate);
// The tutorial run: until his first clear, the kennel is always the same three floors (the user, 2026-12-05), so the
// tips meet the same places every time. 78 is small, and the first room after the way in is a fight.
// (Only the maps are fixed: which enemies stand in each pack is still dealt fresh.)
const TUTOR_SEED = 78;
const tutorRun = () => G.gate === 'kennel' && !G.save.clears && !isRed();
// What the gate's old road paid
const roadXp = () => gateNow().rooms.filter(d => !d.boss).reduce((a, d) => a + (d.xp || 0), 0);
// The old road's rooms whose enemies floor n takes: its first third, then its middle, then the rest. (His first time in
// the kennel, everything is a room easier.)
function floorRooms(n) {
  const road = gateNow().rooms.filter(d => !d.boss), k = road.length, m = G.gate === 'kennel' && !G.save.clears ? Math.max(0, n - 1) : n, a = Math.floor(m * k / 3);
  return road.slice(a, Math.max(a + 1, Math.floor((m + 1) * k / 3)));
}
// Halls keep coming: once he's shut in, more crawl up out of cracks in the floor as the first ones fall, until the hall's
// count is spent. more: how many extra waves a hall holds (picked between; never more than came at first); keep: more come once fewer than this share
// of the first ones are left (and never fewer than two); batch: how many come together (small ones: two more);
// rift: how long a crack glows before what's in it climbs out; gap: between cracks of one batch; away: from him.
const HALL = { more: [1, 3], keep: 0.5, batch: 3, rift: 0.95, gap: 0.2, away: 320, rest: 0.7 };

const Floor = {
  // ---------------------------------------------------------------- making one

  // n: which of the gate's three floors (the same seed makes all three, so a run never deals the same goal twice)
  start(seed = (Math.random() * 1e9) | 0, n = 0) {
    G.bigMap = false;
    this.hookClicks();
    if (G.run.dseed === undefined) { G.run.dseed = seed; G.run.deep = n > 0; }   // (a run's first floor, which is its third if he starts there)
    const m = Dungeon.make(G.gate, seed, LAYOUTS, n);
    if (!m) { enterRoom(0); return; }
    const places = m.places.map(q => ({ ...q, blocks: q.lay.blocks.map(b => ({ ...b, x: b.x + q.x, y: b.y + q.y })), known: false, seen: false, packs: [] }));
    const ways = m.ways.filter(w => !w.cut).map((w, k) => ({ ...w, k, seen: false }));
    // (the first doorway of each passage is always the one into its first place)
    const onEdge = (q, [x, y]) => (x >= q.x && x <= q.x + q.W && (y === q.y || y === q.y + q.H)) || (y >= q.y && y <= q.y + q.H && (x === q.x || x === q.x + q.W));
    for (const w of ways) if (!onEdge(places[w.a], w.doors[0])) { w.doors = [...w.doors].reverse(); w.floor = [...w.floor].reverse(); }
    const r = G.room = {
      floor: m, n, xp: roadXp() * FLOOR.times * FLOOR.share[n] * (isRed() ? RED.pay : 1), i: 0, W: m.W, H: m.H, def: { xp: 0 }, wave: -1, cleared: true, portal: null, title: 3.2,
      places, ways, blocks: places.flatMap(q => q.blocks), things: [], threads: [], shut: new Set(), locked: new Set(), active: null, broken: 0, need: m.G.need,
      fire: null, firePots: 3, owed: {},
      debt: G.run.owes || 0,   // (a floor he left and came back to pays nothing until this much is earned again)
    };
    G.run.floorXp = r.debt; G.run.owes = 0;
    r.def.xp = Math.round(r.xp * FLOOR.pact);
    this.rects(r);
    // the anchors: a dark splinter of the gate in the middle of each, quiet until he strikes it
    const each = r.xp * FLOOR.anchors / r.need;
    r.anchors = places.filter(q => q.job === 'anchor').map((q, n) => {
      const a = new Anchor(q, n, each);
      r.things.push(a);
      return a;
    });
    // packs in the halls, and in the two rooms that will hold rewards later
    // (from the part of the old road this floor stands for)
    const mixes = floorRooms(n).flatMap(d => d.mixes);
    for (const q of places) {
      if (!['hall', 'memory', 'find'].includes(q.job)) continue;
      const n = q.job === 'hall' ? 2 : 1;
      for (let k = 0; k < n; k++) {
        const wave = pick(pick(mixes)), types = wave.flatMap(([t, c]) => Array(isHorde(t) ? c * 2 : c).fill(t)), at = this.clearSpot(q, k ? 0.25 : 0.6);
        q.packs.push({ place: q.i, x: at.x, y: at.y, left: types, members: [], awake: false });
      }
      // and what is still to come up out of the floor, once he's shut in
      if (q.job === 'hall') {
        const more = [];
        for (let k = HALL.more[0] + Math.floor(Math.random() * (HALL.more[1] - HALL.more[0] + 1)); k > 0; k--) more.push(...pick(pick(mixes)).flatMap(([t, c]) => Array(isHorde(t) ? c * 2 : c).fill(t)));
        const first = q.packs.reduce((a, k) => a + k.left.length, 0);
        q.flow = { more: more.slice(0, Math.max(4, first)), first, wait: 0 };   // (never more than came at first)
      }
    }
    // a hazard room's hazard, chosen now so that its floor can be painted to match
    for (const q of places) if (q.goal === 'traps') {
      q.hazard = pick(HAZARDS);
      q.lay = { ...q.lay, plates: q.lay.plates.map(([x, y, w, h, set]) => [x, y, w, h, set, q.hazard]) };
    }
    r.packs = places.flatMap(q => q.packs);
    if (isRed()) r.need = r.anchors.length;   // (in a Red Gate every anchor has to break)
    r.rifts = [];
    r.packWeight = (r.packs.reduce((s, k) => s + k.left.reduce((a, t) => a + mobDef(t).xp, 0), 0) + places.reduce((s, q) => s + (q.flow ? q.flow.more.reduce((a, t) => a + mobDef(t).xp, 0) : 0), 0)) || 1;
    // the portal, in the middle of its dais
    const P = places[m.portal];
    r.gate = { x: P.cx, y: P.cy - 60, place: P.i };
    const E = places[m.start];
    r.start = { x: E.cx, y: E.y + E.H - 170 };
    const finish = () => {
      Run.populate(r);   // the fallen hunter, the grave light, the find, the Undertaker (world/run.js)
      this.enter(r.start, true);
      Run.save(n);
    };
    // behind the loading card it is painted a little each frame, and the card keeps moving (ui/loading.js)
    if (Loading.on) { Loading.work(FloorArt.buildSteps(r), finish, r.places.length + r.ways.length); return; }
    FloorArt.build(r);
    finish();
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
    fielded(G.save).forEach((s, k) => {
      const side = k % 2 ? 1 : -1, q = { x: p.x + side * (80 + Math.floor(k / 2) * 70), y: p.y + 30, r: 30 };
      keepInRoom(q);
      spawnWolf(s.type, q.x, q.y, 'ally', s.grade, s);
    });
    Run.guestIn();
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
    this.road(dt);
    if (!p.dead) {
      this.look(false);
      this.wake();
      this.flows(dt);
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
    // the portal: down to the next floor, or from the last one to the boss
    if (r.portal && !G.trans && !p.dead && dist(p, r.portal) < 70) G.trans = r.n < 2 ? { t: 0, floor: r.n + 1 } : { t: 0, to: gateNow().rooms.length - 1 };
    if (G.trans) {
      G.trans.t += dt;
      G.fade = Math.min(1, G.trans.t / 0.35);
      if (G.trans.t >= 0.4) {
        const tr = G.trans; G.trans = null;
        if (tr.floor) { Sfx.play('stoneOpen'); Loading.go({ ...Loading.gate(G.gate, isRed()), sub: `${GATES[G.gate].rank}  -  FLOOR ${tr.floor + 1}` }, () => this.start(G.run.dseed, tr.floor)); } else enterRoom(tr.to);
        return;   // (r is the floor he has just left: nothing more of it runs)
      }
    }
    if (r.title > 0) r.title -= dt;
    if (r.look && r.look.tick) r.look.tick(dt, r);
    if (r.petals) Petals.step(dt, r);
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
      const q = r.places[k.place];
      if (k.awake || (!k.left.length && !(q.flow && q.flow.more.length && k === q.packs[0]))) continue;
      const inside = p.x > q.x + FLOOR.wake && p.x < q.x + q.W - FLOOR.wake && p.y > q.y + FLOOR.wake && p.y < q.y + q.H - FLOOR.wake;
      if (!inside && dist(p, k) > FLOOR.near) continue;
      k.awake = true;
      k.members = k.left.map((type, i) => {
        const a = i * 2.4, d = i ? 50 + (i % 4) * 26 : 0, s = { x: k.x + Math.cos(a) * d, y: k.y + Math.sin(a) * d, r: 30 };
        if (Blocks.at(s.x, s.y, 40)) { s.x = k.x; s.y = k.y; }
        const w = spawnWolf(type, s.x, s.y, 'foe');
        w.pack = k;
        return w;
      });
      RedGate.marked(k, k.members);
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
      if (!this.stirs(q) && !G.enemies.some(e => !e.dead && e.team === 'foe' && !e.stone && this.inPlace2(q, e, 60))) r.locked.delete(i);
    }
    const q = r.places[here];
    if (q && !r.locked.has(here) && p.x > q.x + FLOOR.wake && p.x < q.x + q.W - FLOOR.wake && p.y > q.y + FLOOR.wake && p.y < q.y + q.H - FLOOR.wake
      && (this.stirs(q) || G.enemies.some(e => !e.dead && e.team === 'foe' && !e.stone && this.inPlace2(q, e, 60)))) {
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
  // A hall with more still to come (once its packs are up), or cracks still open in it
  stirs(q) { return !!q.flow && ((q.flow.more.length && q.packs.some(k => k.awake)) || G.room.rifts.some(o => o.place === q.i && !o.done)); },
  // Halls send more as the first ones fall: a few cracks open in the floor away from him, glow, and something climbs out
  flows(dt) {
    const r = G.room, p = G.player;
    for (const q of r.places) {
      const f = q.flow;
      if (!f || !f.more.length || !r.locked.has(q.i) || !q.packs.some(k => k.awake)) continue;
      f.wait -= dt;
      const up = G.enemies.filter(e => !e.dead && e.pack && e.pack.place === q.i).length + r.rifts.filter(o => o.place === q.i && !o.done).length;
      if (f.wait > 0 || up >= Math.max(2, Math.ceil(f.first * HALL.keep))) continue;
      const n = Math.min(f.more.length, isHorde(f.more[0]) ? HALL.batch + 2 : HALL.batch), mid = this.riftSpot(q, p);
      f.more.splice(0, n).forEach((type, i) => {
        let s = { x: mid.x, y: mid.y };
        for (let t = 0; t < 30 && i; t++) { const a = rand(TAU), d = rand(70, 150); s = { x: mid.x + Math.cos(a) * d, y: mid.y + Math.sin(a) * d * 0.8 }; if (this.inPlace2(q, s, -110) && !Blocks.at(s.x, s.y, 50) && !r.rifts.some(o => !o.done && dist(o, s) < 60)) break; }
        r.rifts.push({ x: s.x, y: s.y, type, place: q.i, pack: q.packs[0], t: -i * HALL.gap, dur: HALL.rift, seed: Math.random() * 1000, done: false });
      });
      f.wait = HALL.rift + n * HALL.gap + HALL.rest;
      Sfx.play('stoneOpen');
    }
    for (const o of r.rifts) {
      const was = o.t;
      o.t += dt;
      if (was < 0 && o.t >= 0) { Sfx.play('spikeTell'); FX.crack(o.x, o.y, 30); }
      if (o.t > 0 && !o.done && Math.random() < dt * 16) FX.bit(o.x + rand(-20, 20), o.y + rand(-12, 12), { z: 2, vz: rand(80, 240), life: 0.7, cols: ['#ffb0a0', '#ff4a3a', '#3a0c14'] });
      if (o.done || o.t < o.dur) continue;
      o.done = true;
      const w = spawnWolf(o.type, o.x, o.y, 'foe');
      w.pack = o.pack; o.pack.members.push(w);
      Cam.shake(3, 0.15);
      FX.bitBurst(o.x, o.y, 6, 22, { speed: 220, up: 380, life: 0.7, cols: ['#ffb0a0', '#ff4a3a', '#5a1020', '#1a0810'] });
    }
    r.rifts = r.rifts.filter(o => !o.done || o.t < o.dur + 0.6);
  },
  // Clear floor in a hall, well away from him, and not right in a doorway
  riftSpot(q, p) {
    let best = null, far = -1;
    for (let t = 0; t < 40; t++) {
      const s = this.clearSpot(q, Math.random()), d = dist(s, p), door = Math.min(...this.doorsOf(q.i).map(([x, y]) => Math.hypot(x - s.x, y - s.y)));
      if (door < 200) continue;
      if (d > HALL.away && d < HALL.away + 500) return s;
      if (d > far) { far = d; best = s; }
    }
    return best || this.clearSpot(q, 0.5);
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
    r.gifts = near.gifts; r.rests = 0;
    for (const g of r.gifts) if (g.id === 'pact' && G.run.paid['pact' + r.n]) g.used = true;   // (he has bled here already this run)
    this.chart();   // by its light he can read the floor: the fallen hunter, the find and the grave light go on his map
    Sfx.play('gift');
    FX.ring(camp.x, camp.y, 20, 220, '#ffb03c', 0.7, 10);
  },

  // The floor's fallen hunter, find and grave light go on his map, and their places with them
  chart() {
    const r = G.room;
    if (!r || !r.floor || r.charted) return;
    r.charted = true;
    for (const k of r.marks || []) r.places[k.place].known = true;
  },

  // ---------------------------------------------------------------- the shadow road (fast travel)

  // With the large map open, a click goes to the map, not to his sword. (game.js reads the controls; this wraps it once.)
  hookClicks() {
    if (this.hooked) return;
    this.hooked = true;
    const read = window.readCtrl;
    window.readCtrl = function () {
      const m = Input.mouse;
      if (G.bigMap && G.room && G.room.floor) { if (m.lp) Floor.clicked = { x: m.x, y: m.y }; m.lp = m.rp = false; Floor.held = true; }
      const c = read();
      if (Floor.held) { c.lightHeld = false; c.lightDown = false; if (!m.l) Floor.held = false; }   // (and holding that click isn't a chain of light attacks)
      return c;
    };
  },
  // Whether he can take the road now: out of a fight, with nothing near
  canTravel() {
    const r = G.room, p = G.player;
    if (p.dead || r.active || r.travel || r.locked.size || p.state !== 'move') return false;
    return !G.enemies.some(e => !e.dead && !e.stone && !e.hidden && e.team === 'foe' && dist(p, e) < SPRINT.near);
  },
  // Whether a place can be travelled to, and if not, why (shown on the map)
  canReach(q) {
    const r = G.room;
    if (!q.seen) return 'NOT VISITED';
    if (q.job === 'portal' && !r.portal) return 'PORTAL SHUT';
    if (q.packs.some(k => (k.awake ? k.members.some(m => !m.dead) : k.left.length))) return 'ENEMIES THERE';
    if (q.i === this.regionAt(G.player.x, G.player.y)) return 'YOU ARE HERE';
    return null;
  },
  // Where he comes up in a place
  landing(q) {
    const r = G.room;
    if (q.job === 'camp' && r.fire) return r.fire;
    if (q.i === r.floor.start) return r.start;
    if (q.job === 'portal') return { x: r.gate.x, y: r.gate.y + 220 };
    if (!q.land) { const a = this.anchorAt(q); q.land = a ? { x: a.x, y: a.y + 160 } : this.clearSpot(q, 0.6); }
    return q.land;
  },
  anchorAt(q) { return G.room.anchors.find(a => a.place === q.i); },
  travel(q) {
    const r = G.room, p = G.player, to = this.landing(q);
    r.travel = { to, t: 0, moved: false };
    G.bigMap = false; G.lockInput = true;
    p.vx = p.vy = 0;
    Sfx.play('soul');
    FX.ring(p.x, p.y, 10, 90, '#7a5cff', 0.5, 6);
  },
  // He sinks into his own shadow, and rises from it in the other place, with his shadows.
  road(dt) {
    const r = G.room, tr = r.travel, p = G.player, SINK = 0.5;
    if (!tr) return;
    if (p.dead) { r.travel = null; G.lockInput = false; return; }
    tr.t += dt;
    if (!tr.moved) {
      G.fade = Math.min(1, tr.t / SINK);
      if (Math.random() < dt * 40) FX.smoke(p.x + rand(-20, 20), p.y + rand(-8, 8), '#6a4cff', { up: 120, size: 10, life: 0.6, spread: 14 });
      if (tr.t < SINK) return;
      tr.moved = true;
      p.place(tr.to.x, tr.to.y, p.aim); p.px = p.x; p.py = p.y;
      G.allies.filter(a => !a.temp && !a.dead).forEach((a, k) => {
        const q = { x: p.x + (k % 2 ? 1 : -1) * (70 + (k >> 1) * 60), y: p.y + 30, r: a.r };
        keepInRoom(q, 10);
        a.x = a.px = q.x; a.y = a.py = q.y; a.kx = a.ky = 0;
        if (a.rig && a.rig.reset) a.rig.reset(a.x, a.y, a.ang);
      });
      Cam.snap(scrX(p.x, p.y), scrY(p.x, p.y, 45));
      G.fade = 1;
      this.look(true);
      Sfx.play('gift', 0.6);
      FX.ring(p.x, p.y, 10, 130, '#7a5cff', 0.6, 8);
      for (let i = 0; i < 20; i++) FX.smoke(p.x, p.y, '#7a5cff', { spread: 26, up: 260, life: 0.9, size: 11 });
      return;
    }
    if (tr.t > SINK + 0.35) { r.travel = null; G.lockInput = false; }
  },

  // ---------------------------------------------------------------- anchors

  // A blow of his (shape) has landed somewhere: did it strike a quiet anchor?
  struck(src, shape) {
    const r = G.room;
    if (!r || !r.floor || src !== G.player || G.player.dead) return;
    const v = r.things.find(q => q.vault && !q.used && Shape.hits(shape, q));
    if (v) v.hit();
    if (r.active) return;
    const a = r.anchors.find(q => !q.on && !q.broken && Shape.hits(shape, q));
    if (a) this.wakeAnchor(a);
  },
  wakeAnchor(a) {
    const r = G.room, q = r.places[a.place], lay = q.lay, at = l => (l || []).map(([x, y, ...more]) => [x + q.x, y + q.y, ...more]);
    a.on = true; a.jolt = 1;
    a.xp = r.broken < r.need || hasDeal('toll') ? a.full : a.full / 2;
    r.active = a; r.base = r.def;
    const mixes = floorRooms(r.n).flatMap(d => d.mixes), spots = lay.spots ? at(lay.spots) : [[q.cx - q.W * 0.3, q.cy], [q.cx + q.W * 0.3, q.cy], [q.cx, q.y + 300]];
    r.def = { xp: a.xp, goal: a.goal, hazard: q.hazard, layout: q.layout, spots, plates: at(lay.plates), zones: lay.zones && lay.zones.map(([x0, y0, x1, y1]) => [x0 + q.x, y0 + q.y, x1 + q.x, y1 + q.y]), waves: GOALS[a.goal].fight ? swell(pick(mixes), false) : [] };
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
    workDone();   // (a party through the Low Gate comes home with him now: shadows/dispatch.js)
    if (a.goal === 'traps') Run.hazardChoice(a);   // a hazard room cleared: a choice of memories (world/run.js)
    else Run.anchorChoice(a);                      // any other anchor too (v0.48.0)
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
    let k = Math.round(o[acc]) - (o[acc + 'Paid'] || 0);
    o[acc + 'Paid'] = (o[acc + 'Paid'] || 0) + k;
    const r = G.room, cut = Math.min(k, r.debt || 0);
    r.debt -= cut; k -= cut;
    G.run.floorXp = (G.run.floorXp || 0) + k;
    gainXp(k);
  },
  // A foe from a pack has died: its share of what the packs pay
  packXp(e) {
    if (!e.paid) { e.paid = true; this.pay(G.room.xp * FLOOR.packs * e.def.xp / G.room.packWeight, e, 'packs'); }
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
    for (const o of r.rifts) if (!o.done) r.places[o.place].flow.more.unshift(o.type);
    r.rifts = [];
    for (const q of r.places) if (q.flow) q.flow.wait = 0;
    r.locked.clear(); r.shut.clear(); r.travel = null;
    for (const k of r.packs) if (k.awake) { k.left = k.members.filter(w => !w.dead).map(w => w.type); k.awake = false; k.members = []; }
    const keep = G.player;
    // Pall: once a floor, he gets up where he fell
    const pall = hasDeal('pall') && !r.pallUsed && keep ? { x: keep.x, y: keep.y } : null;
    if (pall) r.pallUsed = true;
    G.player = new Player();
    G.player.potions = r.fire ? r.firePots : potionStart();
    G.sub = 'play';
    this.enter(pall || r.fire || r.start, false);
    G.player.hurtFlash = 0;
    if (keep) Sfx.play('soul');
  },

  // ---------------------------------------------------------------- on screen

  // Words and signs that belong to things in the world (inside withCam, after uiStart)
  words() {
    const r = G.room, p = G.player;
    // over a quiet anchor, its goal
    for (const a of r.anchors) if (!a.on && !a.broken && dist(p, a) < 900) {
      stamp(iconArt(GOALS[a.goal].icon), scrX(a.x, a.y) - 9, scrY(a.x, a.y, 150) - 9);
      if (dist(p, a) < 320) { txt(GOALS[a.goal].name, scrX(a.x, a.y), scrY(a.x, a.y, 120), 12, '#ffffff', 'center', 700, 2, 'line'); txt('STRIKE IT TO BEGIN', scrX(a.x, a.y), scrY(a.x, a.y, 104), 10, '#b8ccec', 'center', 600, 1, 'line'); }
    }
    // the shut portal: a dark mark for each anchor still needed
    if (!r.portal && dist(p, r.gate) < 1000) for (let i = 0; i < r.need; i++) diamond(scrX(r.gate.x, r.gate.y) + (i - (r.need - 1) / 2) * 22, scrY(r.gate.x, r.gate.y, 150), 6, roadNow().glow, '#04050f', i < r.broken ? 1 : 0, '#1a2444');
  },

  // under: where the left column is free, below the shadows' names
  hud(under = 98) {
    const r = G.room, p = G.player, kb = G.keysBox;
    // M or Tab opens the large map over the game; he can keep moving with it open
    if (Bind.pressed('map') && G.sub === 'play') { G.bigMap = !G.bigMap; Bind.eat('map'); Sfx.play('gift', 0.4); }
    if (p.dead || G.sub !== 'play') G.bigMap = false;
    // anchors left, as marks after the floor's number (the line under it belongs to the shadows)
    const ax = 28 + txtWidth(`${gateNow().rank}   ${isRed() ? 'RED GATE' : `FLOOR ${r.n + 1} / 3`}`, 12, 2) + 20;
    for (let i = 0; i < r.need; i++) diamond(ax + i * 16, 53, 5, roadNow().glow, '#04050f', i < r.broken ? 1 : 0, '#1a2444');
    // coming onto a floor: which one it is
    if (r.title > 0) {
      ctx.save(); ctx.globalAlpha = clamp(r.title / 0.8, 0, 1) * clamp((3.2 - r.title) / 0.4, 0, 1);
      txt(isRed() ? 'RED GATE' : `FLOOR ${['ONE', 'TWO', 'THREE'][r.n]}`, VW / 2, 168, 30, isRed() ? '#ff8a90' : '#ffffff', 'center', 800, 3, 'line');
      txt(isRed() ? 'THE WAY OUT IS SEALED. BREAK EVERY ANCHOR' : r.n === 2 ? 'ITS PORTAL OPENS ON THE BOSS' : 'FIND THE PORTAL DOWN', VW / 2, 196, 12, isRed() ? RED.col : roadNow().glow, 'center', 700, 2, 'line');
      ctx.restore();
    }
    // an unlit grave light within reach: its glow shows at the edge of the screen
    const gl = r.things.find(t => t instanceof GraveLight && !t.on);
    if (gl && !r.active && !G.bigMap && dist(p, gl) < LIGHTS.reach) goalPointer(gl, 'uLight', '#cfe6ff');
    // shut in a hall that still stirs: how many are still to come
    const hq = r.places[this.regionAt(p.x, p.y)];
    if (hq && hq.flow && r.locked.has(hq.i) && this.stirs(hq) && !G.bigMap) {
      const n = hq.flow.more.length + r.rifts.filter(o => o.place === hq.i && !o.done).length;
      if (n) txt(`MORE RISING  -  ${n}`, VW / 2, 46, 12, '#ff9a8a', 'center', 700, 2, 'line');
    }
    // the portal's direction, once the first thread is lit
    if (r.threads.length && !r.active && !G.bigMap) goalPointer(r.gate, 'gPortal');
    if (G.bigMap) { this.map(24, 70, 812, 566, true); this.legend(848, 70, 408, 566); this.clicked = null; return; }
    this.clicked = null;
    const y = kb ? kb.y + kb.h + 10 : 22;
    this.map(VW - 24 - 230, y, 230, 176);
    if (r.places.filter(q => q.seen).length < 3) txt('UNCHARTED', VW - 24 - 115, y + 164, 10, '#56607e', 'center', 700, 3);
    txt(`[${Bind.label('map')}] MAP`, VW - 24 - 8, y + 176 + 16, 10, '#7fa8d8', 'right', 700, 1, 'line');
  },

  // The map: only where he's been and what he has seen, tilted like the floor, on a slate chart (pixel/floor-art.js).
  // big: the large one (M or Tab), with icons for what he has found, the way he faces, and the shadow road.
  map(x, y, w, h, big = false) {
    const r = G.room, p = G.player, glow = roadNow().glow, ch = FloorArt.chart(r, Math.round(w * UI_S), Math.round(h * UI_S), !big);
    const X = v => x + ch.X(v) / UI_S, Y = v => y + ch.Y(v) / UI_S, T = G.time;
    if (big) box(0, 0, VW, VH, 'rgba(2,3,10,0.6)');
    stamp(ch.c, x, y);
    const outline = (q, col, t) => { const a = X(q.x), b = Y(q.y), c = X(q.x + q.W) - a, d = Y(q.y + q.H) - b; box(a - t, b - t, c + t * 2, 2, col); box(a - t, b + d - 2 + t, c + t * 2, 2, col); box(a - t, b - t, 2, d + t * 2, col); box(a + c - 2 + t, b - t, 2, d + t * 2, col); };
    // a shut place pulses with the gate's light
    for (const i of r.locked) if (Math.floor(T * 4) % 2) outline(r.places[i], glow, 2);
    const icon = (id, px, py, dim) => stamp(iconArt(id, dim), px - 18, py - 18);   // (an icon is 36 across on screen)
    for (const a of r.anchors) {
      if (!r.places[a.place].known) continue;
      if (big) { if (r.places[a.place].seen) icon(GOALS[a.goal].icon, X(a.x), Y(a.y), a.broken); else diamond(X(a.x), Y(a.y), 4, '#56607e'); }
      else if (!a.broken) diamond(X(a.x), Y(a.y), 3, a.on ? '#ffffff' : glow);
    }
    const camp = r.places.find(q => q.job === 'camp'), gate = r.places[r.gate.place];
    if (camp && camp.seen) { if (big) icon('gRest', X(camp.cx), Y(camp.cy), !r.fire); else if (r.fire) diamond(X(camp.cx), Y(camp.cy), 3, '#ffb03c'); }
    if (gate.known) { if (big && gate.seen) icon('gPortal', X(r.gate.x), Y(r.gate.y), !r.portal); else diamond(X(r.gate.x), Y(r.gate.y), big ? 5 : 3, r.portal ? glow : '#4a5478', '#04050f', r.portal ? 1 : 0, '#1a2444'); }
    // what the fire showed him (or the Undertaker's oil): the fallen hunter, the find, the grave light
    if (r.charted) for (const k of r.marks) { if (big) icon(k.icon, X(k.x), Y(k.y), k.done()); else if (!k.done()) diamond(X(k.x), Y(k.y), 3, k.col); }
    if (r.taker && camp && camp.seen) { if (big) icon('uTaker', X(r.taker.x) + 14, Y(r.taker.y) + 10); }
    for (const s of G.souls) diamond(X(s.x), Y(s.y), big ? 4 : 2, '#b49cff');
    // him: a mark that breathes, and on the large map a pointer the way he faces
    const px = Math.round(X(p.x)), py = Math.round(Y(p.y)), beat = Math.floor(T * 6) % 6;
    if (big) {
      const ring = 8 + beat * 2;   // (a diamond of pixels spreading out from him)
      for (let t = 0; t <= ring; t += 2) for (const [sx, sy] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) box(px + sx * t - 1, py + sy * (ring - t) - 1, 2, 2, beat < 4 ? '#9a7cff' : '#5a3cc0');
      const a = Math.atan2(Math.sin(p.aim) * TILT, Math.cos(p.aim));
      for (let i = 6; i <= 14; i += 2) box(Math.round(px + Math.cos(a) * i) - 1, Math.round(py + Math.sin(a) * i) - 1, 2, 2, i > 11 ? '#b49cff' : '#ffffff');
      diamond(px, py, 4, '#ffffff', '#140a34');
    } else diamond(px, py, 3, beat < 3 ? '#ffffff' : '#c8b4ff', '#140a34');
    if (!big) return;
    txt(gateNow().name.toUpperCase(), x + w / 2, y + 27, 13, '#e4ecff', 'center', 700, 3, 'line');
    // the shadow road: the place under the cursor lights up if he can go there; a click takes him
    const m = Input.mouse, ok = this.canTravel();
    const under = r.places.find(q => q.known && m.x >= X(q.x) && m.x <= X(q.x + q.W) && m.y >= Y(q.y) && m.y <= Y(q.y + q.H));
    if (under) {
      const why = ok ? this.canReach(under) : 'NOT DURING A FIGHT';
      outline(under, why ? '#6a7090' : '#b49cff', 4);
      txt(why || 'CLICK TO TRAVEL', X(under.cx), Y(under.y) - 12, 10, why ? '#9aa4c4' : '#e0d4ff', 'center', 700, 2, 'line');
      const k = this.clicked;
      if (k && !why && k.x >= X(under.x) && k.x <= X(under.x + under.W) && k.y >= Y(under.y) && k.y <= Y(under.y + under.H)) this.travel(under);
    }
    txt(`CLICK A CLEARED ROOM TO TRAVEL     ${Bind.both('map')}  CLOSE`, x + w / 2, y + h - 26, 10, '#8aa0c8', 'center', 700, 1, 'line');
  },

  // Beside the large map: what each mark on it means. The anchors listed are this floor's own.
  legend(x, y, w, h) {
    const r = G.room, glow = roadNow().glow, rows = [], art = [];
    let at = y + 58;
    const pitch = r.charted ? (r.taker ? 30 : 32) : 39;   // (more to list once the floor is charted)
    const row = (kind, draw, name, say) => { rows.push({ kind, ly: at + 19, draw, name, say }); art.push({ kind, y: Math.round((at + 19 - y) * UI_S) }); at += pitch; };
    const head = text => { art.push({ kind: 'sep', y: Math.round((at + 6 - y) * UI_S) }); rows.push({ head: text, ly: at + 22 }); at += 30; };
    const icon = (id, dim) => (px, py) => stamp(iconArt(id, dim), px - 18, py - 18);
    row('med', (px, py) => { for (let t = 0; t <= 10; t += 2) for (const [sx, sy] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) box(px + sx * t - 1, py + sy * (10 - t) - 1, 2, 2, '#7a5cff'); diamond(px, py, 4, '#ffffff', '#140a34'); }, 'YOU', 'Points the way you face');
    head(`ANCHORS  -  BREAK ${r.need}`);
    for (const a of r.anchors) row('med', icon(GOALS[a.goal].icon, a.broken), GOALS[a.goal].name + (a.broken ? '  -  BROKEN' : ''), GOALS[a.goal].say);
    head('ON THIS FLOOR');
    row('med', icon('gRest', !r.fire), 'FIRE', r.fire ? 'Lit. You rise here if you fall' : 'Light it to rest, and to rise here');
    row('med', icon('gPortal', !r.portal), 'PORTAL', r.portal ? 'Open. The way to the boss' : 'Opens once enough anchors break');
    row('med', (px, py) => diamond(px, py, 4, '#b49cff'), 'FLAME', 'A fallen foe to raise as a shadow');
    if (r.charted) for (const k of r.marks) row('med', icon(k.icon, k.done()), k.name + (k.done() ? (k.icon === 'uLight' ? '  -  LIT' : '  -  DONE') : ''), k.say);
    if (r.taker) row('med', icon('uTaker', false), 'THE UNDERTAKER', 'Three boons by the fire. One is free');
    head('ROOMS');
    row('slab', null, 'EXPLORED', 'Click one to travel there');
    row('chalk', null, 'GLIMPSED', 'Seen, but not yet entered');
    row('sealed', null, 'SEALED', 'Shut until its enemies fall');
    stamp(FloorArt.legend(Math.round(w * UI_S), Math.round(h * UI_S), art), x, y);
    txt('LEGEND', x + w / 2, y + 27, 13, '#e4ecff', 'center', 700, 3, 'line');
    const mx = x + 44;
    for (const q of rows) {
      if (q.head) { txt(q.head, x + w / 2, q.ly, 9, '#8aa0c8', 'center', 700, 1, 'line'); continue; }
      if (q.draw) q.draw(mx, q.ly);
      txt(q.name, x + 84, q.ly - (q.say ? 3 : -4), 11, '#e4ecff', 'left', 700, 2, 'line');
      if (q.say) txt(q.say, x + 84, q.ly + 12, 9, '#9aa8c8', 'left', 600, 1, 'line');
    }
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

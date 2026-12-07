'use strict';
// The hunter: a small sprite, about 38 art pixels tall and under three heads high, in eight facings.
// His head, body and every leg pose are hand-drawn pixel maps (pixel/hunter-art.js). The arms, the
// cloth and the sword are drawn around them, frame by frame, from the pose the rig is in.

const PK = h => packRGB(...hexRGB(h));
function hunterChars(P) {
  if (P.chars) return P.chars;
  const c = {};
  const set = (keys, cols) => [...keys].forEach((k, i) => { c[k] = PK(cols[i]); });
  set('12345', P.hair); set('xX', P.streak); set('asS', P.skin); set('kKJ', P.scarf); set('pqrtv', P.coat); set('gG', P.trim);
  set('uU', P.shirt); set('lL', P.leather); set('eBy', [P.eye, P.belt, P.buckle]); set('i', [P.iris]); set('zZ', P.lining); set('cC', P.soul); set('nNM', P.legs); set('oOQ', P.boots);
  // the far leg sits in shadow
  const dim = h => rgbHex(mixRGB(hexRGB(h), [22, 12, 24], 0.42));
  set('67', [P.legs[0], dim(P.legs[2])]); set('89', [P.boots[0], dim(P.boots[2])]);
  // hand-picked ramps for the parts that move freely: dark, middle, light, highlight
  const R = (d, m, l, h, sep = d) => ({ d: PK(d), m: PK(m), l: PK(l), h: PK(h), sep: PK(sep), rgb: hexRGB(m) });
  if (P.armour) gearChars(P, c, R, dim);
  // the same colours with near and far swapped, for the other half of the run
  const swap = { ...c, n: c['6'], N: c['7'], M: c['7'], o: c['8'], O: c['9'], Q: c['9'], 6: c.n, 7: c.M, 8: c.o, 9: c.O };
  if (P.armour) Object.assign(swap, { Y: c.I, T: c.P, I: c.Y, P: c.T });
  // (the fire in the Empty Helm only dips when he blinks)
  P.chars = { open: c, shut: { ...c, e: c.s, i: P.armour === 'helm' ? c.c : c.e }, swap };
  const k = P.coat;
  P.R = {
    coat: R(k[1], k[2], k[3], k[4], k[0]), sleeve: R(k[1], k[2], k[3], k[4], k[0]),
    bracer: R(P.leather[0], rgbHex(mixRGB(hexRGB(P.leather[0]), hexRGB(P.leather[1]), 0.55)), P.leather[1], P.trim[1], P.boots[0]),
    plate: R(...P.plate, P.coat[0]), lining: R(P.lining[0], rgbHex(mixRGB(hexRGB(P.lining[0]), hexRGB(P.lining[1]), 0.7)), P.lining[1], P.lining[1], P.coat[0]),
    hand: R(P.skin[0], P.skin[1], P.skin[2], P.skin[2], P.skin[0]), scarf: R(P.scarf[0], P.scarf[1], P.scarf[2], P.scarf[2]),
    legs: R(P.legs[0], P.legs[1], P.legs[2], P.legs[2]), greave: R(P.boots[0], P.boots[1], P.boots[2], P.plate[3]),
    legsD: R(P.legs[0], dim(P.legs[2]), dim(P.legs[2]), P.legs[1]), greaveD: R(P.boots[0], P.boots[1], dim(P.boots[2]), P.boots[2]),
    steel: R(P.steel[0], P.steel[1], P.steel[2], P.steel[3]), guard: R(...P.guard, P.guard[2], P.guard[0]), grip: ramp(P.grip),
  };
  return P.chars;
}

// hip height; hips to collar; how long the rig's arms are drawn; blade length; and which way the
// blade points on screen (right, up) when it lies on his shoulder, for each facing
const HUN = {
  hip: 15, chest: 8, arm: 0.52, blade: 27,
  rest: [[-0.8, 0.6], [-0.75, 0.66], [-0.6, 0.8], [-0.6, 0.8], [0.8, 0.6], [0.72, 0.7], [0.75, 0.66], [0.6, 0.8]],
};

// Where the small sprite's right hand and blade tip are, in ground units, so effects that trace the
// blade (the smear) follow the drawn sword and not the taller rig.
function hunterBlade(J) {
  const z = J.z || 0, k = HUN.arm, w = 4.8 / ART_S, st = J.st, up = ((st ? st[0].x : HUN.hip) + 6) / ART_S, fw = (J.ba[0].y + J.ba[0].u) / ART_S;
  const sh = { x: J.root.x - Math.sin(J.aU) * w + Math.cos(J.aS) * fw, y: J.root.y + Math.cos(J.aU) * w + Math.sin(J.aS) * fw, u: z + up - (st ? 0 : Math.max(0, BODY.hipH - (J.pel.u - z)) * 0.3) };
  const ha = { x: sh.x + (J.haR.x - J.shR.x) * k, y: sh.y + (J.haR.y - J.shR.y) * k, u: sh.u + (J.haR.u - J.shR.u) * k };
  const b = HUN.blade / ART_S / BODY.blade;
  const at = q => ({ x: ha.x + (J.tip.x - J.grip.x) * b * q, y: ha.y + (J.tip.y - J.grip.y) * b * q, u: ha.u + (J.tip.u - J.grip.u) * b * q });
  return { tip: at(1.06), inner: at(0.4) };
}
// The drawn left (free) hand, in the world, the same way.
function hunterHandL(J) {
  const z = J.z || 0, k = HUN.arm, w = 4.8 / ART_S, st = J.st, up = ((st ? st[0].x : HUN.hip) + 6) / ART_S, fw = (J.ba[0].y + J.ba[0].u) / ART_S;
  const sh = { x: J.root.x + Math.sin(J.aU) * w + Math.cos(J.aS) * fw, y: J.root.y - Math.cos(J.aU) * w + Math.sin(J.aS) * fw, u: z + up - (st ? 0 : Math.max(0, BODY.hipH - (J.pel.u - z)) * 0.3) };
  return { x: sh.x + (J.haL.x - J.shL.x) * k, y: sh.y + (J.haL.y - J.shL.y) * k, u: sh.u + (J.haL.u - J.shL.u) * k };
}

// Which drawn legs to use, and how: { rows, flip, chars, up } (up lifts the whole sprite).
function hunterLegs(f, ch) {
  const [v, flip] = VIEW8[f.dL];
  if (f.stance !== 'run') return { rows: HUNTER_LEGS[f.stance][v], flip, chars: ch.open, up: 0 };
  // walking backwards plays the run the other way round
  const g = f.back ? 7 - f.gait : f.gait, side = v === 'S' || v === 'N';
  if (side) return { rows: HUNTER_LEGS.run[v][g % 4], flip: g >= 4, chars: ch.open, up: g % 4 === 3 ? 1 : 0 };
  // seen from the right, the right leg is the near one; from the left, the left leg is
  const q = (g + (flip ? 0 : 4)) % 8;
  return { rows: HUNTER_LEGS.run[v][q % 4], flip, chars: q >= 4 ? ch.swap : ch.open, up: q % 4 === 3 ? 1 : 0 };
}

// The grave-caller's sword, from the hand H toward the tip T: a black greatsword with bright edges,
// barbs above the guard, a core of soul fire (hot when he fights) and a length of broken chain.
function hunterSword(H, T, P, hot, tick) {
  const R = P.R, dx = T.x - H.x, dy = T.y - H.y, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, soul = P.soul.map(PK);
  const at = (d, w = 0) => ({ x: H.x + ux * d - uy * w, y: H.y + uy * d + ux * w });
  const pom = at(-3.4);
  prPart();
  for (let i = 1; i <= 5; i++) prDot({ x: pom.x + Math.sin(tick * 0.7 + i * 0.7) * 0.18 * i - ux * 0.5, y: pom.y + i }, i % 2 ? R.plate.l : R.plate.d);
  prPart();
  prCap(pom, at(1.4), 0.8, 0.8, R.grip);
  prDot(pom, R.guard.h);
  prPart();
  // seen nearly end on, only the width of it shows
  const g0 = 1.8, B = Math.max(1.5, L - g0), q = k => g0 + B * k;
  const own = P.blade, half = L > 9 && own ? own.half : L > 9 ? [[0, 1.4], [0.1, 1.5], [0.15, 3.4], [0.22, 2.3], [0.8, 2.8], [1, 0.2]] : [[0, 1.3], [0.7, 1.9], [1, 0.4]];
  const wide = (j, sd) => half[j][sd < 0 && half[j].length > 2 ? 2 : 1];   // (a blade's back edge can have its own shape)
  prPoly([...half.map(([k, w]) => at(q(k), w)), ...half.map((h, j) => at(q(h[0]), -wide(j, -1))).reverse()], R.steel, 0);
  const lit = -uy * PLX + ux * PLY > 0 ? 1 : -1;
  for (const sd of [-lit, lit]) {
    for (let k = half.length - 2; k > 0; k--) prLine(at(q(half[k][0]), sd * (wide(k, sd) - 0.5)), at(q(half[k + 1][0]), sd * Math.max(0, wide(k + 1, sd) - 0.5)), sd === lit ? R.steel.h : R.steel.l, true);
  }
  if (L > 9) { const [k0, k1] = own ? own.core : [0.2, 0.8], k = (k1 - k0) / 6; prLine(at(q(k0)), at(q(k1)), soul[1], true); if (hot) prLine(at(q(k0 + k)), at(q(k1 - k * 2)), soul[2], true); }
  prDot(at(q(1) - 0.4), R.steel.h);
  if (own && own.maul) {
    // all of its weight is at the end: a blunt face on one side, a hooked beak on the other, and a point on top
    const b = P.maulR = P.maulR || (([d, m, l, h]) => ({ d: PK(d), m: PK(m), l: PK(l), h: PK(h), sep: PK(d), rgb: hexRGB(m) }))(P.maul), e = L > 9 ? q(1) + 0.4 : q(1) - 0.5, k = L > 9 ? 1 : 0.5;
    const M = (d, w) => at(e - d * k, w), edge = (col, ...pts) => { for (let j = 1; j < pts.length; j++) prLine(M(...pts[j - 1]), M(...pts[j]), col, true); };
    prPart(); prPoly([M(4, 1.8), M(0, 0), M(4, -1.8)], b, 0);
    prPart(); prPoly([M(10, -1), M(10.4, -4.4), M(7.4, -9.4), M(6.4, -5), M(3, -1)], b, 0);
    edge(b.l, [9.6, -2], [9.8, -4.4], [7.4, -8.8]);
    prPart(); prPoly([M(10, -2), M(10, 2.4), M(11.6, 4), M(11.6, 8), M(1.6, 8), M(1.6, 4), M(3.2, 2.4), M(3.2, -2)], b, 0);
    edge(b.l, [10.9, 4.2], [10.9, 7.3], [2.4, 7.3], [2.4, 4.2]);
    edge(b.d, [10.6, 4.6], [2.6, 4.6]);
    edge(soul[hot ? 2 : 1], [7.4, 3.2], [5.8, 0.8], [7, -1.4]);
    prDot(M(10.9, 7.3), b.h); prDot(M(2.4, 7.3), b.h); prDot(M(7.4, -8.8), b.h);
    prDot(M(0, 0), b.h);
  }
  prPart();
  prCap(at(g0, -3.4), at(g0, 3.4), 0.8, 0.8, R.guard);
  prDot(at(g0 + 1.3, -4), R.guard.l); prDot(at(g0 + 1.3, 4), R.guard.l);
  prDot(at(g0), soul[2]);
  return [at(q(0.2)), at(q(0.95))];
}

// How the body is carried, in whole art pixels. A sprite falls apart when its chest and head round
// to a new pixel on different frames, so all of it is held until one part has clearly moved, then
// every part is rounded again in the same frame. Nothing else may place the chest or the head.
function carried(mem, key, v) {
  const h = mem.held;
  if (!h || mem.heldKey !== key || v.some((x, i) => Math.abs(x - h[i]) > (i === 3 ? 1.4 : 0.7))) { mem.held = v.map(Math.round); mem.heldKey = key; }
  return mem.held;
}

// How far the head tips with the body, in degrees (forward is +): most of it from the shoulders, and
// more if the pose pushes the head further on. It follows the spine but never as far, so he keeps his
// eyes up. reach: how many pixels above its base his face is. `tilt` scales it (0 is the old, upright head).
// Past 16 degrees, or 1 pixel of nod, the small face falls apart: tools/head.html shows every tilt.
const NOD = { tilt: 1, body: 2, neck: 4, max: 16, step: 8, row: 10, reach: 5 };
// Swinging: the head turns a step toward the blade once the sword hand is `turn` units out to a side (back under
// `back`), tips `roll` degrees per unit it is out, and nods back with the blade raised over `high`, forward under `low`.
const SWING_HEAD = { turn: 18, back: 9, roll: 0.75, high: 12, low: -22 };
// The rows a nod repeats and drops in each view: [crown, jaw or nape]. The eyes and fringe are never cut.
const NOD_ROWS = { S: [6, 16], SE: [6, 16], E: [6, 16], NE: [6, 11], N: [6, 11] };
const HEAD_PAD = 6, HEAD_PIVOT = [7.5, 15.5];

// The head of a view, tipped. roll: degrees clockwise on screen. nod: 1 if the crown tips toward
// the viewer, -1 if away (from in front that tucks the chin; from behind it tips his head back). It turns
// by sliding whole rows and columns (three shears), so the hand-drawn pixels are kept, with no gaps
// and no blur. Returns the rows, already mirrored, with HEAD_PAD empty pixels on every side.
function hunterHead(view, flip, roll, nod, maps = HUNTER_HEAD) {
  const cache = hunterHead.kept = hunterHead.kept || {}, key = view + flip + roll + '/' + nod + (maps === HUNTER_HEAD ? '' : 'helm');
  if (cache[key]) return cache[key];
  let rows = maps[view].slice();
  if (nod) {
    const [crown, low] = NOD_ROWS[view], more = nod > 0 ? crown : low, less = nod > 0 ? low : crown;
    rows = rows.flatMap((r, i) => (i === less ? [] : i === more ? [r, r] : [r]));
  }
  const P = HEAD_PAD, W = rows[0].length + P * 2, H = rows.length + P * 2;
  let px = [];
  rows.forEach((r, y) => [...r].forEach((ch, x) => { if (ch !== '.') px.push([x, y, ch]); }));
  // turned in the art's own frame and mirrored afterwards, so left and right match exactly
  const a = (flip ? -roll : roll) * Math.PI / 180, kx = -Math.tan(a / 2), ky = Math.sin(a), [cx, cy] = HEAD_PIVOT;
  if (a) {
    px = px.map(([x, y, ch]) => {
      x += Math.round(kx * (y - cy)); y += Math.round(ky * (x - cx)); x += Math.round(kx * (y - cy));
      return [x, y, ch];
    });
    // a speck of skin left hanging off the chin
    const near = ([x, y]) => px.filter(q => Math.abs(q[0] - x) < 2 && Math.abs(q[1] - y) < 2).length - 1;
    px = px.filter(q => !'asS'.includes(q[2]) || q[1] < 16 || near(q) > 2);
  }
  const out = [...Array(H)].map(() => Array(W).fill('.'));
  for (const [x, y, ch] of px) { const X = flip ? W - 1 - (x + P) : x + P; if (out[y + P] && X >= 0 && X < W) out[y + P][X] = ch; }
  return (cache[key] = out.map(r => r.join('')));
}

// Rasterises one frame into st. f: { dS (the way he faces: his feet and his lean), dB (chest and
// arms: the same, or one step round as he winds up a heavy attack), dH (head), dL (drawn legs), stance (stand, lunge,
// run; or pose: the action's own, from J.st), gait (0..7), back (running backwards), rest (0..1: the sword going up onto his shoulder),
// hot (fighting), dead, tick, blink }
function hunterFrame(st, J, P, f, opts) {
  const ch = hunterChars(P), chars = f.blink ? ch.shut : ch.open, S = ART_S, z = J.z || 0, R = P.R;
  prBegin(-62, -78, 62, 40);
  if (f.dead) {
    prPart();
    prArt(P.armour === 'helm' ? HELM_DOWN : P.armour ? IRON_DOWN : HUNTER_DOWN, chars, -16, -7);
    hunterSword({ x: 23, y: 5 }, { x: -3, y: 8 }, P, false, 0);
    if (P.armour) { gearDown(P); gearEdge(P); }
    st.glow = []; st.fx = [];
    return sprKeep(st, true, opts.tint, opts.rim);
  }
  const a = f.dB * DIR_ANG, c = Math.cos(a), n = Math.sin(a), aS = f.dS * DIR_ANG, cS = Math.cos(aS), nS = Math.sin(aS);
  const spin = aS - J.aS, rc = Math.cos(spin), rn = Math.sin(spin);
  // a rig vector turned so the pose lines up with the way he is drawn facing, then scaled to art
  // pixels. It is not turned again when the chest twists, so a swing is one smooth sweep.
  const vec = (p, q, k = 1) => {
    const x = p.x - q.x, y = p.y - q.y;
    return { x: (x * rc - y * rn) * S * k, g: (x * rn + y * rc) * S * k, u: (p.u - q.u) * S * k };
  };
  // a point in the chest's frame (forward, right, up), and in the frame of the feet
  const loc = (fw, sd, u) => ({ x: c * fw - n * sd, g: n * fw + c * sd, u });
  const locS = (fw, sd, u) => ({ x: cS * fw - nS * sd, g: nS * fw + cS * sd, u });
  const add = (p, q) => ({ x: p.x + q.x, g: p.g + q.g, u: p.u + q.u });
  const Q = p => ({ x: p.x, y: p.g * TILT - p.u });

  // the legs set how high the hips are; a deep crouch sinks the body a little further
  const sp = f.stance === 'pose' ? { f: J.st[0].y, L: J.st[2], R: J.st[3] } : null;
  const legs = sp ? null : hunterLegs(f, ch), run = f.stance === 'run', crouch = BODY.hipH - (J.pel.u - z);
  // on guard he stays light on his feet
  const drop = run ? (f.gait % 4 === 1 ? 1 : 0) : f.stance === 'lunge' ? clamp(Math.round((crouch - 8) * 0.18), 0, 2) + (f.tick % 6 < 3 ? 1 : 0) : 0;
  // coming out of a low action he rises into the run instead of popping up
  const B = J.ba, [ph, pf, pt, pd] = carried(st, f.stance + f.dS + f.dB, [sp ? B[0].x : run ? clamp((15 - B[0].x) * 0.5, 0, 3) : 0, sp ? B[0].y : clamp(B[0].y, -2, 2), sp ? B[0].u : clamp(B[0].u, -4, 4), B[1].x]);
  const tall = sp ? ph : (f.stance === 'lunge' ? 12 : HUN.hip) + legs.up, hip = tall - drop - (sp ? 0 : ph);
  const breath = !run && f.stance === 'stand' && f.tick % 16 < 8 ? 1 : 0;
  // the hips move over the feet, the shoulders tip past them, and it all comes down as it tips. The
  // head is placed from the shoulders, never on its own. (Glancing about, his shoulders go with it.)
  const x0 = Math.round(cS * pf), y0 = Math.round(nS * pf * TILT);
  // tipping carries the face forward, so the neck doesn't have to slide as far
  const deg = clamp(pt * NOD.body + pd * NOD.neck, -NOD.max, NOD.max) * NOD.tilt, far = pt * 0.35 + pd - Math.sin(deg * Math.PI / 180) * NOD.reach;
  const bx = Math.round(cS * pt) - Math.round(n * (f.look || 0)), by = Math.round(nS * pt * TILT + Math.abs(pt) * 0.16);
  // The neck only bends in a frame where the shoulders move too (or if it is far out).
  const sw = f.swing || [0, 0], at = [f.stance, f.dS, f.dB, x0 + bx, y0 + by - hip, sw].join(), nx = Math.round(cS * far), ny = Math.round(nS * far * TILT + Math.abs(pt + far) * 0.12);
  if (!st.neck || st.neck.at !== at || Math.abs(nx - st.neck.x) > 1 || Math.abs(ny - st.neck.y) > 1) st.neck = { at, x: nx, y: ny, tip: 0 };
  // The head tips with the spine, from the same held numbers, and only in a frame where the neck moves
  if (st.neck.tip === 0) {
    Object.assign(st.neck, { tip: 1, roll: clamp(Math.round(deg * cS / NOD.step) * NOD.step + sw[0], -NOD.max, NOD.max) + 0, nod: clamp(Math.round(deg * nS / NOD.row) + sw[1], -1, 1) + 0 });
  }
  const hx = x0 + bx + st.neck.x, hy = y0 + by + st.neck.y;
  const P0 = { x: x0, g: y0 / TILT, u: 0 };

  // the coat's long tails, from the rig's cloth: two torn panels with folds and a lit edge. From the
  // front it is their red lining that shows.
  const tail = (arr, sd, len) => arr.map((q, i) => add(n > 0.3 ? loc(-1.2, sd * (3 + i * 1.8), hip + 0.5) : loc(-1.2 - i * 1.1, sd * (2.6 + i * 1.6), hip + 0.5), vec(q, arr[0], len)));
  const skirt = () => {
    const len = P.armour === 'plate' ? 0.5 : 0.8;   // (the Warden's is cut short, for his greaves)
    const tl = tail(J.tailL, -1, len).map(q => add(q, P0)), tr = tail(J.tailR, 1, len).map(q => add(q, P0)), k = tl.length - 1;
    const mid = tl.map((q, i) => ({ x: (q.x + tr[i].x) / 2, g: (q.g + tr[i].g) / 2, u: (q.u + tr[i].u) / 2 + i * 0.7 }));
    for (const q of [...tl, ...tr, ...mid]) q.u = Math.max(2, q.u);
    for (const [edge, lit] of [[tl, true], [tr, false]]) {
      prPart();
      const cl = n > 0.3 ? R.lining : R.coat, h0 = Q(edge[k]), h1 = Q(mid[k]), hem = [];
      for (let t = 1; t < 5; t++) hem.push({ x: h0.x + (h1.x - h0.x) * t / 5, y: h0.y + (h1.y - h0.y) * t / 5 + (t % 2 ? -2.2 : 0.8) });
      prPoly([...edge.map(Q), ...hem, ...mid.slice().reverse().map(Q)], cl, 0.55);
      // a deep fold down each panel, and light catching its outer edge
      const fold = edge.map((q, i) => ({ x: (q.x * 0.45 + mid[i].x * 0.55), g: (q.g * 0.45 + mid[i].g * 0.55), u: q.u * 0.45 + mid[i].u * 0.55 }));
      for (let i = 1; i < k; i++) prLine(Q(fold[i]), Q(fold[i + 1]), cl.sep, true);
      const out = edge.map((q, i) => ({ x: (q.x * 0.82 + mid[i].x * 0.18), g: (q.g * 0.82 + mid[i].g * 0.18), u: q.u * 0.82 + mid[i].u * 0.18 }));
      if (lit === (c >= -0.3)) for (let i = 1; i < k; i++) prLine(Q(out[i]), Q(out[i + 1]), cl.l, true);
    }
  };

  const shoulder = sd => add(loc(0, sd * 4.8, hip + 5.6 - breath), { x: x0 + bx, g: (y0 + by) / TILT, u: 0 });
  // what armour is placed by (see gear-art.js)
  const onChest = (fw, sd, u) => add(loc(fw, sd, hip + u - breath), { x: x0 + bx, g: (y0 + by) / TILT, u: 0 });
  const AB = { c, n, lean: pt, p: onChest, at: (fw, sd, u) => Q(onChest(fw, sd, u)), near: (fw, sd) => n * fw + c * sd, x: (fw, sd) => c * fw - n * sd, g: (fw, sd) => n * fw + c * sd };   // (lean: how far his shoulders tip forward)
  const cape = () => { if (P.armour === 'helm') gearCape(P, AB, Q, sd => tail(sd < 0 ? J.tailL : J.tailR, sd, 0.8).map(q => add(q, P0)), n); };
  const collar = under => { if (P.armour) gearCollar(P, AB, under); };
  const mix = (p, q, t) => ({ x: p.x + (q.x - p.x) * t, g: p.g + (q.g - p.g) * t, u: p.u + (q.u - p.u) * t });
  const hand = {}, arms = {}, rest = f.stance === 'stand' ? f.rest : 0;
  for (const [k, sd] of [['L', -1], ['R', 1]]) {
    const s0 = shoulder(sd);
    let el, ha;
    if (f.stance === 'stand') {
      // at ease: the sword hand low at his side, the other resting by his belt with the elbow out
      el = add(s0, loc(-1, sd * 1.7, -4.2));
      ha = add(s0, sd > 0 ? loc(1.2, 1.5, -8.2) : loc(1.6, 0.6, -6.6));
      // then the sword hand comes up to his shoulder
      if (sd > 0) {
        const q = Math.sin(Math.PI * rest);   // out in front of him while the blade spins
        el = mix(el, add(s0, loc(1.2 + q, 1.8 + q, -4.6)), rest); ha = add(mix(ha, add(s0, loc(3.4, 0.8, -1.2)), rest), loc(q * 2.4, q * 2, q * 1.5));
      }
    } else { el = add(s0, vec(J['el' + k], J['sh' + k], HUN.arm)); ha = add(s0, vec(J['ha' + k], J['sh' + k], HUN.arm)); }
    hand[k] = ha;
    arms[k] = {
      pts: [s0, el, ha],
      near: ha.g - y0 / TILT + (c * sd > 0.3 ? 3 : c * sd < -0.3 ? -4 : 0) - by / TILT > (n < -0.3 ? 1.5 : -1),
      f: () => {
        prPart();
        const A = Q(s0), E = Q(el), H = Q(ha), at = (p, q, t) => ({ x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t });
        if (P.armour) { gearArm(P, A, E, H, Q(add(el, loc(-3.2, sd * 2.6, 1.2))), sd); return; }
        prCap(A, E, 1.8, 1.5, R.sleeve);                              // sleeve
        prCap(E, at(E, H, 0.35), 1.5, 1.5, R.sleeve);
        prEll({ x: A.x, y: A.y - 0.4 }, 2.2, 1.9, R.sleeve);           // the shoulder seam
        prPart();
        if (sd > 0) {
          prCap(at(E, H, 0.35), at(E, H, 0.85), 1.6, 1.4, R.bracer);   // a strapped bracer
          prDot(at(E, H, 0.42), R.bracer.h);
          prPart();
          prEll(H, 1.15, 1.15, R.hand);
        } else {
          // the hand that raises the dead: a black gauntlet, its knuckles lit by soul fire
          prCap(at(E, H, 0.2), at(E, H, 0.85), 2.1, 1.6, R.plate);
          prPart();
          prEll(H, 1.5, 1.4, R.plate);
          prDot(H, PK(P.soul[1]));
        }
      },
    };
  }

  st.hand = Q(hand.L);   // where the dark hand is drawn, from his feet (for Arise)

  // the pauldron on his sword shoulder: two plates and a spike
  const padFar = c < -0.5, padFarL = c > 0.5;
  const padL = () => { if (P.armour) gearShoulder(P, AB, -1); };
  const pauldron = () => {
    if (P.armour) { gearShoulder(P, AB, 1); return; }
    const A = Q(shoulder(1)), o = -n, oy = c * TILT;
    prPart();
    prCap({ x: A.x + o * 1.6, y: A.y - 1.6 + oy }, { x: A.x + o * 4 - c * 1.4, y: A.y - 5 + oy * 1.6 }, 1.1, 0.5, R.plate);
    prPart();
    prEll({ x: A.x + o * 1, y: A.y + 0.8 + oy * 0.6 }, 2.9, 2, R.plate);
    prPart();
    prEll({ x: A.x + o * 0.6, y: A.y - 1 + oy * 0.5 }, 3, 2.1, R.plate);
    prDot({ x: A.x + o * 0.6, y: A.y - 0.4 + oy * 0.5 }, PK(P.soul[1]));
  };

  // the blade: where the rig holds it, or swinging up and over to lie on his shoulder
  let bd = vec(J.tip, J.grip, HUN.blade / (BODY.blade * S));
  const gl = hand.R;
  let twirl = null;
  if (rest) {
    // it whirls once round his hand on the way up, and now and then he taps it on his shoulder
    const B = HUN.blade, [ox, ou] = HUN.rest[f.dB], a0 = Math.atan2(bd.u, bd.x), a1 = Math.atan2(ou, ox), way = ox < 0 ? 1 : -1;
    const turn = way * ((((a1 - a0) * way) % TAU + TAU) % TAU + TAU), e = smooth(rest), flat = Math.min(1, e * 3);
    const A = a0 + turn * e + way * -(f.tap || 0), L = lerp(Math.hypot(bd.x, bd.u), B, flat);
    if (rest < 1) twirl = { A, back: turn * (e - smooth(Math.max(0, rest - 0.15))), L };
    bd = { x: Math.cos(A) * L, g: bd.g * (1 - flat), u: Math.sin(A) * L };
  }
  let blade = null;
  const weapon = () => { const a0 = PR.cur, sk = sheathLen(P); blade = hunterSword(Q(gl), Q(add(gl, { x: bd.x * sk, g: bd.g * sk, u: bd.u * sk })), P, f.hot, f.tick); blade.ids = [a0 + 1, PR.cur]; };

  const [tv, tf] = VIEW8[f.dB], [hv, hf] = VIEW8[f.dH];
  // an action's legs are built from the hip, knee and foot, in the same colours as the drawn ones
  const posedLegs = () => {
    const leg = (F, sd) => {
      const hp = add(P0, locS(0, sd * 1.9, hip - 0.4)), an = locS(F.x, F.y * (0.4 + 0.6 * Math.abs(nS)), F.u + 1.7), back = F.x < sp.f - 3;
      const pole = locS(1, sd * 0.18, back && hip < 9 ? -0.6 : 0.2);
      const k = ik2({ x: hp.x, y: hp.g, u: hp.u }, { x: an.x, y: an.g, u: an.u }, 8, 8, { x: pole.x, y: pole.g, u: pole.u });
      const G3 = p => ({ x: p.x, g: p.y, u: Math.max(1.3, p.u) }), kn = G3(k.mid), ft = G3(k.end);
      const toe = add(ft, F.u > 1.5 && back ? locS(1.2, 0, -1.8) : locS(2.6, sd * 0.4, -0.3));
      toe.u = Math.max(1.1, toe.u);
      return { hp, kn, ft, toe, g: hp.g * 0.3 + ft.g * 0.7 };
    };
    const two = [leg(sp.L, -1), leg(sp.R, 1)].sort((p, q) => p.g - q.g);
    two.forEach((l, i) => {
      const dark = !i && Math.abs(cS) > 0.3, T = dark ? R.legsD : R.legs, B = dark ? R.greaveD : R.greave;
      const H = Q(l.hp), K = Q(l.kn), F = Q(l.ft), W = Q(l.toe);
      prPart(); prCap(H, K, 2.5, 1.9, T);
      prPart(); prCap(F, W, 1.5, 1.2, B);
      prPart(); prCap(K, F, 2.1, 1.5, B);
      prDot({ x: K.x - 0.6, y: K.y - 0.6 }, B.h);
      if (P.armour && nS > -0.5) gearKnee(P, K, Q(add(l.kn, locS(2.2, 0, 2.6))), dark);
    });
  };
  const drawLegs = () => { if (sp) { posedLegs(); return; } prPart(); prArt(P.armour ? gearLegs(legs.rows, VIEW8[f.dL][0]) : legs.rows, legs.chars, -legs.rows[0].length / 2, -tall, legs.flip); };
  // above the belt each row slides over with the lean, so the body bends from the waist
  const torso = () => {
    prPart();
    (P.armour ? IRON_TORSO : HUNTER_TORSO)[tv].forEach((row, r) => {
      // crouched low, the front of the coat folds away from the knees
      if (sp && r > HUN.chest + Math.max(2, Math.round(hip * 0.4))) return;
      const k = clamp((HUN.chest - r) / 7, 0, 1), x = x0 + Math.round(bx * k) - 7, y = y0 - (hip + HUN.chest) + r + Math.round(by * k) + (r < 5 ? breath : 0);   // the chest falls with each breath, and the head with it
      if (by < 0 && r < HUN.chest) prArt([row], chars, x, y + 1, tf);   // leaning away opens gaps between rows: fill them
      prArt([row], chars, x, y, tf);
    });
  };
  const headY = -(hip + 24) + hy + breath, headX = hx - 8;
  st.at = { hx: headX, hy: headY, cx: x0 + bx, cy: y0 + by - hip + breath, b: f.dB, h: f.dH, l: f.dL, st: f.stance, roll: st.neck.roll, nod: st.neck.nod };   // for tools/sync.html
  const helm = P.armour === 'helm', headArt = hunterHead(hv, hf, st.neck.roll, st.neck.nod, helm ? HELM_HEAD : HUNTER_HEAD);
  // (armour on his head turns about the same point that his head does)
  const tip = st.neck.roll * Math.PI / 180, hC = Math.cos(tip), hN = Math.sin(tip);
  const onHead = (x, y) => ({ x: hx + x * hC - (y - HEAD_PIVOT[1]) * hN, y: headY + HEAD_PIVOT[1] + x * hN + (y - HEAD_PIVOT[1]) * hC });
  const cH = Math.cos(f.dH * DIR_ANG), nH = Math.sin(f.dH * DIR_ANG);
  const horns = under => { if (helm) gearHorns(P, (fw, sd, u) => onHead(cH * fw - nH * sd, 8 - u + (nH * fw + cH * sd) * TILT * 0.25 + st.neck.nod), cH, nH, under); };
  const head = () => {
    horns(true);
    prPart(); prArt(headArt, chars, headX - HEAD_PAD, headY - HEAD_PAD);
    horns(false);
  };
  // two ragged ends of scarf streaming from the knot behind his neck
  const scarf = () => {
    const root = add(add({ x: x0 + bx, g: (y0 + by) / TILT, u: hip + 6 - breath }, loc(-2.2, 0, 0)), { x: 0, g: 0, u: 0 });
    for (const [side, len, w] of [[1.7, 0.7, 0.95], [-1.1, 1.02, 1.2]]) {
      prPart();
      const r0 = add(root, loc(0, side, 0));
      const pts = J.scarf.map((q, i) => { const v = vec(q, J.scarf[0], len); return add(add(r0, loc(0, Math.sign(side) * i * 0.75, 0)), { x: v.x, g: v.g, u: v.u + Math.sin(f.tick * 0.8 + i + side) * 0.35 * i }); });
      for (const q of pts) q.u = Math.max(1, q.u);
      const P2 = pts.map(Q);
      prChain(P2, [w * 0.8, w, w * 1.25, w * 1.4, w * 1.2], R.scarf, 0.8);
      // a fold down its length, and a torn, forked end
      const e = P2[4], d = P2[3], ux = e.x - d.x, uy = e.y - d.y, L = Math.hypot(ux, uy) || 1;
      for (const q of [-1, 1]) {
        const m = 2 + (q > 0 ? 1.2 : 0);
        prCap({ x: e.x - uy / L * q * w * 0.7, y: e.y + ux / L * q * w * 0.7 }, { x: e.x + ux / L * m - uy / L * q * w * 1.1, y: e.y + uy / L * m + ux / L * q * w * 1.1 }, 0.7, 0.5, R.scarf, 0.8);
      }
      prLine(P2[1], P2[3], R.scarf.d, true);
    }
  };

  const toViewer = n > 0.3, away = n < -0.3;
  bd = bladeInSight(st, f, bd, gl, { cx: x0 + bx, cg: (y0 + by) / TILT, hip, away, still: !rest && !twirl, Q });
  const wMid = add(gl, { x: bd.x * 0.5, g: bd.g * 0.5, u: bd.u * 0.5 });
  const wNear = wMid.g - (y0 + by) / TILT > (away ? 2 : -1);
  // the blade never covers the face
  // (from behind there is no face to cover: there the blade goes over his head if it is nearer than he is)
  const overFace = (rest > 0 && c < -0.5) || !away && segDist({ x: hx, y: headY + (helm ? 12 : 13) }, Q(gl), Q(add(gl, bd))) < (P.armour || P.blade ? 10 : 6.5) + (P.blade && P.blade.maul ? 1 : 0);

  gearWings(P, AB, Q, f, false, toViewer, away, st);
  if (toViewer) { cape(); scarf(); skirt(); }
  collar(true);
  for (const k of ['L', 'R']) if (!arms[k].near) arms[k].f();
  if (!wNear || overFace) weapon();
  if (padFar) pauldron();
  if (padFarL) padL();
  if (!toViewer && !away) { cape(); skirt(); }
  gearSheath(P, AB, true);
  drawLegs();
  if (away) skirt();
  torso();
  gearSheath(P, AB, false);
  if (away) cape();
  // arms in front of the body go under the chin, unless a hand is raised past it
  // (dark plate would blot out his face or the helm's eyes, so there the arm goes behind his head)
  const blots = k => { const [A, E, H] = arms[k].pts.map(Q), F = { x: hx, y: headY + (helm ? 11.5 : 13) }; return Math.min(segDist(F, A, E), segDist(F, E, H)) < 8; };
  const over = k => hand[k].u > hip + 9 && !(P.armour && blots(k));
  for (const k of ['L', 'R']) if (arms[k].near && !over(k)) arms[k].f();
  if (P.armour && !(away && P.armour === 'plate')) collar(false);
  // (big shoulders go over the scarf, so that it never hides them. The helm's are blades, which would cut it up)
  const scarfUnder = P.armour && !helm;
  if (scarfUnder && !toViewer && !away) scarf();
  if (!padFar) pauldron();
  if (!padFarL) padL();
  if (!scarfUnder && !toViewer && !away) scarf();
  // (from behind, the wings cover his back, arms and shoulders, and only his head and scarf go over them)
  gearWings(P, AB, Q, f, true, toViewer, away, st);
  head();
  if (away && P.armour === 'plate') collar(false);   // (a high collar stands behind his head)
  if (away) scarf();
  for (const k of ['L', 'R']) if (arms[k].near && over(k)) arms[k].f();
  if (wNear && !overFace) weapon();

  // what glows, kept with the frame, and the soul fire: single pixels of light drawn over it
  st.glow = []; st.fx = [];
  const rnd = k => { const v = Math.sin((f.tick + 1) * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
  const ember = (x, y, b, a) => st.fx.push({ x: Math.round(x), y: Math.round(y), c: P.soul[b], a });
  if (blade) {
    const [p, q] = blade;
    const seen = (x, y) => {
      const X = Math.floor(x - PR.ox), Y = Math.floor(y - PR.oy);
      if (X < 0 || Y < 0 || X >= PR.w || Y >= PR.h) return false;
      const id = PR.id[Y * PR.SW + X];
      return !id || (id >= blade.ids[0] && id <= blade.ids[1]);
    };
    for (const t of [0.15, 0.5, 0.85]) {
      const x = p.x + (q.x - p.x) * t, y = p.y + (q.y - p.y) * t;
      if (seen(x, y)) st.glow.push({ x, y, r: f.hot ? 7 : 5, a: f.hot ? 0.13 : 0.06, c: P.edgeGlow });
    }
    for (let k = 0, m = f.hot ? 11 : 4; k < m; k++) {
      const t = rnd(k), up = rnd(k + 40) * (f.hot ? 5 : 4);
      const x = p.x + (q.x - p.x) * t + (rnd(k + 20) - 0.5) * 4, y = p.y + (q.y - p.y) * t - up;
      if (seen(x, y)) ember(x, y, up < 1.6 ? 1 : 0, 1 - up / 6);
    }
  }
  // the trail of the whirling blade
  if (twirl) {
    const h = Q(gl);
    for (let j = 1; j <= 14; j++) {
      const A = twirl.A - twirl.back * j / 14;
      for (const [r, b] of [[0.97, 2], [0.86, 1], [0.72, 0]]) if (j < 14 * r) ember(h.x + Math.cos(A) * twirl.L * r, h.y - Math.sin(A) * twirl.L * r, b, 0.85 * (1 - j / 15));
    }
  }
  const gh = Q(hand.L);
  if (arms.L.near) {
    st.glow.push({ x: gh.x, y: gh.y, r: 4, a: f.hot ? 0.22 : 0.12, c: P.edgeGlow });
    for (let k = 0; k < 3; k++) { const up = rnd(k + 60) * 5; ember(gh.x + (rnd(k + 70) - 0.5) * 3, gh.y - 1 - up, up < 2 ? 1 : 0, 0.9 - up / 7); }
  }
  // when he fights his eyes catch the fire, and it trails behind them for a moment
  if (f.hot && !f.blink && n > -0.3) {
    const hc = Math.cos(f.dH * DIR_ANG);
    // (a head turned away shows no eyes; a tipped head may have them on two rows)
    headArt.forEach((row, y) => [...row].forEach((ch0, x) => {
      if (ch0 !== 'i') return;
      const ex = headX - HEAD_PAD + x, ey = headY - HEAD_PAD + y;
      ember(ex, ey, 1, 0.8);
      if (Math.abs(hc) > 0.5) ember(ex - Math.sign(hc), ey - 1, 0, 0.45);
    }));
  }
  // knocked over: the body as drawn, turned about his hips (and what glows with it)
  if (f.roll) prRoll(f.roll, x0, y0 - hip, [...st.glow, ...st.fx], y0, blade && blade.ids);
  if (P.armour) gearEdge(P);
  return sprKeep(st, true, opts.tint, opts.rim);
}

// opts: rig (its gait), act (attacking or dashing: frames change faster), cue (names the moment: a
// new one changes the frame at once), coil (winding up a heavy attack), dead, alpha, tint, ghost,
// light (from Light.at), rim (its colour), rest (0..1, the sword on his shoulder), mem (where to keep the frame), fresh (always redraw)
// roll (radians, + clockwise: the whole body tipped over, knocked down or falling; his lowest point stays on the floor)
// The blade can hang behind him and vanish: his back half turned, standing; trailing behind as he runs toward you; or
// a heavy attack chopping down in line with his body, seen from behind. Then it is turned out to his side, round the
// upright, as far as it takes to show. It keeps its turn from frame to frame (st) and eases to a new one, so that it
// never flips about as he runs. bd: the blade from the hand gl, in (x, g, u); o: cx, cg the body's middle on the
// ground, hip, away (his back to us), still (not twirling it up onto his shoulder), Q the screen projection.
// (Used by pixel/hunter.js and by the jobs' own drawing in jobs/look.js.)
function bladeInSight(st, f, bd, gl, o) {
  if (!((f.show || !f.hot) && o.still)) { st.wTurn = 0; return bd; }
  const { cx, cg, Q } = o, top = Q({ x: cx, g: cg, u: o.hip + 21 }).y, foot = Q({ x: cx, g: cg, u: 0 }).y, wide = f.stance === 'stand' ? 10 : 14;
  const at = (v, k) => ({ x: gl.x + v.x * k, g: gl.g + v.g * k, u: gl.u + v.u * k });
  const behind = v => at(v, 0.5).g - cg <= (o.away ? 2 : -1);
  const hid = v => { let k = 0; for (let i = 2; i <= 8; i++) { const q = Q(at(v, i / 8)); if (Math.abs(q.x - cx) < wide && q.y > top && q.y < foot) k++; } return k / 7; };
  // how much of it shows: the length it has on screen, less the part behind him
  const shows = v => { const q = Q(v); return Math.hypot(q.x, q.y) * (1 - hid(v)); };
  const spin = (v, t) => ({ x: v.x * Math.cos(t) - v.g * Math.sin(t), g: v.x * Math.sin(t) + v.g * Math.cos(t), u: v.u });
  const full = Math.hypot(bd.x, bd.g, bd.u), was = st.wDir === f.dB ? st.wTurn || 0 : null, held = was || 0;
  let want = 0;
  if (behind(bd) && shows(bd) < full * (held ? 0.85 : 0.62)) {
    // (a small cost for each step it turns, and for leaving the turn it has, so that it settles and stays)
    let bs = shows(bd) - Math.abs(held) * 2;
    for (let i = 1; i <= 12; i++) for (const sd of [1, -1]) { const t = sd * i * 0.17, sc = shows(spin(bd, t)) - i * 0.3 - (sd < 0 ? 0.2 : 0) - Math.abs(t - held) * 2 - (held * t < 0 ? 12 : 0); if (sc > bs) { want = t; bs = sc; } }
  }
  // It keeps to the side it turned to (swinging across would pass the blade behind him). While he runs the same way it
  // keeps the turn it has until the blade shows plainly without it. It lets go slowly, so one stride where the blade
  // swings into sight doesn't send it back and forth, unless the turn it still has now hides the blade more than none.
  if (want === 0 && f.stance === 'run' && held && shows(bd) < full * 0.9) want = held;
  const rate = want === 0 && held && shows(spin(bd, held)) >= shows(bd) * 0.9 ? 0.05 : 0.3;
  st.wDir = f.dB; st.wTurn = was === null ? want : held + clamp(want - held, -rate, rate);
  return st.wTurn ? spin(bd, st.wTurn) : bd;
}
// moves whose blade, once it has come down, is kept in sight the same way: the heavy attacks (a chop seen from behind
// would hide it behind him), The Verdict's drops and the Gallows Hook throw
let SHOW_BLADE = /^(HEAVY|RISING|REAP|GRAVE|GH\d|MH\d|DROP|HEADSMAN|GF_DROP|GALLOWS)(wind|hold|active|rec)/;
function pixBiped(g, J, styleKey, opts = {}) {
  const P = HUNTER_PAL[styleKey] || HUNTER_PAL.A;
  const rig = opts.rig, mem = opts.mem || (rig ? (rig.spr = rig.spr || {}) : (pixBiped.mem = pixBiped.mem || {}));
  // the legs: running, a low fighting stance, a stride held through a dash or a leap, or at ease
  const now = G.time, z = J.z || 0, sp = rig ? Math.hypot(rig.vx, rig.vy) : 0;
  const low = BODY.hipH - (J.pel.u - z), placed = !!(rig && rig.c.feet), moving = !!(rig && rig.gaitOn);
  // He turns as one: a single facing, chosen once, that the feet, chest and head all take theirs from.
  // An attack keeps that facing from start to finish. Only a heavy wind-up turns his head and chest
  // one step round, never away from the viewer, and the swing whips them back.
  mem.dS = dir8(J.aS, mem.dS);
  const open = k => Math.sin((mem.dS + k) * DIR_ANG) > Math.sin(mem.dS * DIR_ANG) + 0.01;
  mem.tw = opts.coil && Math.abs(J.tw) > 0.3 && open(Math.sign(J.tw)) ? Math.sign(J.tw) : 0;
  mem.dB = (mem.dS + mem.tw + 8) % 8;
  const stride = z > 6 ? 3 : placed && sp > 380 ? 0 : -1;
  // after a fight he holds his guard for a moment; left alone, he swings the sword up onto his shoulder
  const hurt = !!(rig && rig.flinch > 0.05), busy = opts.act || moving || stride >= 0 || low > 6 || hurt || !!J.st;
  if (opts.act || hurt) mem.fightT = now;
  if (busy || !(mem.busyT <= now)) mem.busyT = now;
  const wary = mem.fightT <= now && now - mem.fightT < 0.9;
  const stance = J.st ? 'pose' : moving || stride >= 0 ? 'run' : opts.act || low > 6 || wary ? 'lunge' : 'stand';
  const rest = opts.rest !== undefined ? opts.rest : clamp(Math.ceil((now - mem.busyT - 1.8) / 0.045), 0, 12) / 12;
  // at rest he looks about him, and taps the sword on his shoulder
  const idle = rest === 1 && opts.rest === undefined && !J.st, beat = Math.floor(now * 10), tap = idle ? [0.14, 0.26, 0.12][beat % 47] || 0 : 0;
  // Swinging, his head goes with the blade: it turns a step toward the side the sword is out on (never away from
  // the viewer), and hunterFrame tips it after the blade and nods it with the blade's height.
  // (only while a weapon is swung: a dash, a step or a flinch keeps the head as it was)
  const swg = !!opts.swing, sx = swg ? J.grip.x - J.chest.x : 0, su = swg ? J.grip.u - J.chest.u : 0;
  if (!swg || mem.tw) mem.hk = 0;
  else if (!mem.hk && Math.abs(sx) > SWING_HEAD.turn) {
    const k = [-1, 1].find(k => Math.sign(Math.cos((mem.dB + k) * DIR_ANG) - Math.cos(mem.dB * DIR_ANG)) === Math.sign(sx) && open(k));
    mem.hk = k || 0;
  } else if (mem.hk && Math.abs(sx) < SWING_HEAD.back) mem.hk = 0;
  const look = idle && beat % 90 > 68 ? 1 : 0, dH = (mem.dB + look + (mem.hk || 0) + 8) % 8;
  // (the tip sweeps there a step at a time, at most one step a frame, so a fast cut never snaps the head across)
  // (and only once the blade has moved well past a step, so the tremble of a wind-up doesn't shake it)
  const raw = sx * SWING_HEAD.roll;
  if (!swg) mem.swWant = 0; else if (Math.abs(raw - (mem.swWant || 0)) > NOD.step * 0.85) mem.swWant = clamp(Math.round(raw / NOD.step) * NOD.step, -NOD.max, NOD.max);
  const want = mem.swWant || 0, ftick = Math.floor(now * 30);
  if (mem.swTick !== ftick) { mem.swTick = ftick; mem.swr = (mem.swr || 0) + clamp(want - (mem.swr || 0), -NOD.step, NOD.step); }
  const swing = [mem.swr || 0, swg ? (su > SWING_HEAD.high ? -1 : su < SWING_HEAD.low ? 1 : 0) : 0];
  const gait = moving ? Math.floor(rig.phase * 8) % 8 : Math.max(0, stride);
  // the legs face with the rest of him, unless he has been running another way for a moment (fighting
  // on the run): a quick turn never splits him at the waist
  const off = moving ? Math.abs(angDiff(J.aS, J.aR)) : 0;
  if (off < (mem.split ? 0.6 : 0.95)) { mem.splitT = now; mem.split = false; } else if (now - mem.splitT > 0.12 || !(mem.splitT <= now)) mem.split = true;
  mem.dL = mem.split ? dir8(J.aR, mem.dL) : mem.dS;
  const rev = moving && Math.cos(Math.atan2(rig.vy, rig.vx) - mem.dL * DIR_ANG) < -0.2;
  if (!rev || !(mem.revT <= now)) mem.revT = now;
  const back = rev && now - mem.revT > 0.16;
  const tick = Math.floor(now * (opts.act || J.st ? 30 : moving || (rest > 0 && rest < 1) || P.back ? 20 : 10));   // (worn wings move all the time)
  const blink = !opts.act && now % 4.3 < 0.12;
  const tk = opts.tint && opts.tint.a > 0 ? Math.ceil(opts.tint.a * 6) / 6 : 0;
  const key = [mem.dS, mem.dB, dH, swing, mem.dL, opts.cue, stance, gait, back, rest, !!opts.act, tick, blink, tk, styleKey, opts.dead ? 1 : 0, Math.round((opts.roll || 0) * 18), opts.rim].join();
  if (mem.key !== key || opts.fresh) {
    mem.key = key;
    hunterFrame(mem, J, P, { dS: mem.dS, dB: mem.dB, dH, swing, dL: mem.dL, look, stance, gait, back, rest, tap, hot: !!opts.act, show: SHOW_BLADE.test(opts.cue || ''), tick: Math.floor(now * 10), blink, dead: opts.dead, roll: opts.roll || 0, vx: rig ? rig.vx : 0, vy: rig ? rig.vy : 0 },
      { tint: tk ? { color: opts.tint.color, a: tk } : null, rim: opts.rim });
  }
  const x = scrX(J.root.x, J.root.y), y = scrY(J.root.x, J.root.y, J.z || 0);
  sprPlace(g, mem, x, y, opts);
  if (opts.ghost) sprGhost(mem, x, y, opts.ghostColor || P.ghost, opts.ghostLife || 0.25, opts.ghostTag);
}

// Draws a kept frame with its light, then the parts of it that glow.
function sprPlace(g, mem, x, y, opts) {
  const a = opts.alpha === undefined ? 1 : opts.alpha, li = opts.light;
  // a struck body shudders while the hit holds
  if (opts.jolt) x += (Math.floor(performance.now() / 22) % 2 ? 1 : -1) * opts.jolt / ART_S;
  sprDraw(g, mem, x, y, { alpha: a, shade: li ? li.shade : 0, rimL: li ? li.L : 0, rimR: li ? li.R : 0 });
  const fx = mem.fx || [], gw = mem.glow || [];
  if (!(gw.length + fx.length) || a <= 0) return;
  const M = g.getTransform(), k = APX * M.a / BASE_ZOOM, X = Math.round(M.a * x + M.e), Y = Math.round(M.d * y + M.f), gb = opts.glow === undefined ? 1 : opts.glow;
  g.save();
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalCompositeOperation = 'lighter';
  for (const q of gw) glow(g, X + q.x * k, Y + q.y * k, q.r * k, q.c, Math.min(1, q.a * gb) * a);
  for (const q of fx) { g.globalAlpha = q.a * a; g.fillStyle = q.c; g.fillRect(X + q.x * k, Y + q.y * k, k, k); }
  g.restore();
}

'use strict';
// The spirit animals' ink aura (user, 2026-12-09: "a sort of ink aura, similar to Artorias but ink, looking a bit like
// they're dripping"). Two parts, both near-black ink with a paler wash on their edges:
// - SMOKE: tongues of ink that pour up off the whole body, thickest along the back and the head, curling as they rise,
//   left behind when the animal moves (they keep only a little of its speed), thinning to a wash at their tips;
// - DRIPS: drops that swell on the body's underside (chin, belly, joints, tail and wing tips), hang on a thin neck as
//   they stretch, let go and fall; where they land they leave a blot that spreads and fades (with fx: the court's own
//   ink splats; on a test page: its own blots).
// Whole pixels, no flicker: every shape is drawn solid at a few fixed alpha steps.
//   RnAura.step(S, src, dt, o)  S: any object to keep it on; src: { smoke: [[point, weight]], drip: [[point, weight]],
//     at: {x, y, u} (its middle) }; o: { amt 0..1 (how much it sheds), fx (RnFx, for landings), k (size) }
//   RnAura.draw(g, S, front)    behind the body (front=false) and over it (front=true)

// (user 2026-12-09: "heavier and blacker, rise higher, look like actual ink rather than just smoke") So it is drawn as
// wet ink, not smoke: solid black with a crisp edge, a dark bleed round it, a cold wet sheen on its upper side; as a
// tongue ages it doesn't fade, it draws out thinner into a strand of ink and the strand breaks into beads.
const RN_AURA = { smoke: 30, drip: 5.5, rise: 52, life: 1.7 };
const RN_AURA_C = { core: [7, 6, 10], deep: [16, 14, 22], wash: [34, 32, 44], pale: [118, 114, 130], sheen: [84, 86, 108] };

const RnAura = {
  of(S) { return S.aura || (S.aura = { p: [], d: [], f: [], spots: [], acc: 0, dacc: 0, vx: 0, vy: 0 }); },
  pick(L) { let s = 0; for (const [, w] of L) s += w; let r = Math.random() * s; for (let i = 0; i < L.length; i++) if ((r -= L[i][1]) <= 0) return i; return L.length - 1; },

  step(S, src, dt, o = {}) {
    const A = this.of(S), amt = o.amt === undefined ? 1 : o.amt, k = o.k || 1, at = src.at;
    A.steady = !!src.steady;
    // how fast it is moving (from its middle), smoothed
    if (A.lx !== undefined && dt > 0) { const e = 1 - Math.exp(-10 * dt); A.vx += ((at.x - A.lx) / dt - A.vx) * e; A.vy += ((at.y - A.ly) / dt - A.vy) * e; }
    A.lx = at.x; A.ly = at.y;
    // (already pouring off it when it's first seen: a second of it run at once)
    if (!A.warm && amt > 0.5) { A.warm = 1; for (let i = 0; i < 24; i++) this.step(S, src, 1 / 24, o); }
    // ---- smoke
    if (amt > 0 && src.smoke && src.smoke.length) {
      // (user 2026-12-09 liked the crane's and not the tiger's: a bigger body gets more of the crane's thin curling
      // strands, not fatter ones)
      // (src.rate: a body that sends more of it a second than the crane does sheds less, so its strands stay apart)
      A.acc += dt * RN_AURA.smoke * amt * k * (src.rate || 1);
      while (A.acc >= 1) {
        A.acc -= 1;
        // (user 2026-12-09: it must come off the body and its parts, not sit on it at random) Each tongue grows out of
        // one part of the body and stays rooted to it, moving with it, while it pours up; then it pinches off at the
        // root and drifts up on its own as a strand
        const i = this.pick(src.smoke), q = src.smoke[i][0], dx = q.x - at.x, dy = q.y - at.y, dl = Math.hypot(dx, dy);
        const ox = dl > 2 ? dx / dl : Math.cos(rand(TAU)), oy = dl > 2 ? dy / dl : Math.sin(rand(TAU)), ax = rand(-2.5, 2.5) * k, ay = rand(-2.5, 2.5) * k, au = rand(0, 2) * k;
        const life = rand(0.75, 1.25) * RN_AURA.life;
        A.p.push({ i, ax, ay, au, att: true, hold: life * rand(0.35, 0.6), x: q.x + ax, y: q.y + ay, u: (q.u || 0) + au,
          vx: A.vx * 0.3 + ox * rand(8, 22) + rand(-8, 8), vy: A.vy * 0.3 + oy * rand(6, 16) + rand(-6, 6), vu: rand(0.6, 1.1) * RN_AURA.rise * k,
          t: 0, life, w: rand(3, 5.6) * Math.pow(k, 0.35) * (src.smoke[i][3] || 1), ck: k, tr: [], next: 0, seed: rand(9),
          front: false });   // (all behind: over the pale body even a thin wash read as a stain)
      }
    }
    for (const q of A.p) {
      q.t += dt;
      // its root, on the part it grows out of
      const sp = src.smoke && src.smoke[q.i];
      if (q.att && sp && sp[0]) { q.rx = sp[0].x + q.ax; q.ry = sp[0].y + q.ay; q.ru = (sp[0].u || 0) + q.au; } else q.att = false;
      if (q.t > q.hold) q.att = false;
      // (pulled too long by the body running on, it lets go, rather than stretch into a straight bar)
      if (q.att && q.tr.length && Math.hypot(q.rx - q.tr[0].x, q.ry - q.tr[0].y) > 26 * k) q.att = false;
      // it rises faster as it goes, sways, and loses the speed it took from the body
      const d = Math.exp(-2.2 * dt);
      // (ink curls as it climbs, in long S-bends that widen as it goes)
      const cu = (50 + q.t * 60) * (q.ck || 1);
      q.vx = q.vx * d + Math.sin(q.t * 2.6 + q.seed) * cu * dt; q.vy = q.vy * d + Math.cos(q.t * 2.9 + q.seed * 1.3) * cu * 0.35 * dt;
      q.vu = q.vu * Math.exp(-0.6 * dt) + 34 * dt;
      q.x += q.vx * dt; q.y += q.vy * dt; q.u += q.vu * dt;
      if (q.t >= q.next) { q.next = q.t + 0.045; q.nT = (q.nT || 0) + 1; q.tr.push({ x: q.x, y: q.y, u: q.u, t: q.t, n: q.nT }); if (q.tr.length > 20) q.tr.shift(); }
    }
    A.p = A.p.filter(q => q.t < q.life);
    // ---- drips: swell where they are on the body (they move with it), stretch, let go
    if (amt > 0 && src.drip && src.drip.length) {
      A.dacc += dt * RN_AURA.drip * amt;
      while (A.dacc >= 1) {
        A.dacc -= 1;
        A.d.push({ i: this.pick(src.drip), ox: rand(-2, 2) * k, oy: rand(-2, 2) * k, t: 0, grow: rand(0.55, 1.1), r: rand(1.3, 2.4) * Math.min(1.4, k), hang: rand(4, 9) * k });
      }
    }
    for (const d of A.d) {
      d.t += dt;
      const q = src.drip && src.drip[d.i] ? src.drip[d.i][0] : null;
      if (q) { d.ax = q.x + d.ox; d.ay = q.y + d.oy; d.au = (q.u || 0) - (src.drip[d.i][2] || 0) * k; }
      if (d.t >= d.grow || !q) {
        d.done = true;
        if (d.ax === undefined) continue;
        // let go: falling from the bottom of the stretched drop, with a little of the body's speed
        const f = { x: d.ax, y: d.ay, u: Math.max(0, d.au - d.hang), vx: A.vx * 0.5 + rand(-6, 6), vy: A.vy * 0.5 + rand(-4, 4), vu: rand(-30, -10), t: 0, r: d.r };
        if (o.fx) o.fx.drops.push({ ...f, r: d.r * 0.9 }); else A.f.push(f);
      }
    }
    A.d = A.d.filter(d => !d.done);
    for (const f of A.f) {
      f.t += dt; f.x += f.vx * dt; f.y += f.vy * dt; f.u += f.vu * dt; f.vu -= 820 * dt;
      if (f.u <= 0) { f.down = true; A.spots.push({ x: f.x, y: f.y, r: f.r, t: 0, life: rand(1.6, 2.4), seed: Math.floor(rand(1e4)) }); }
    }
    A.f = A.f.filter(f => !f.down);
    for (const s of A.spots) s.t += dt;
    A.spots = A.spots.filter(s => s.t < s.life);
  },

  // blots under it (test pages only; in the fight the court's splats do this)
  ground(g, S) {
    const A = S.aura; if (!A || !A.spots.length) return;
    const L = PixLayer.begin(g);
    for (const s of A.spots) {
      const k = s.t / s.life, r = s.r * (1 + Math.min(1, s.t / 0.25) * 0.9), a = k < 0.5 ? 0.75 : k < 0.75 ? 0.5 : 0.25, [X, Y] = rnScr(s.x, s.y);
      L.oval(X, Y, r + 0.8, (r + 0.8) * 0.55, rnPx(RN_AURA_C.wash, a * 0.6));
      L.oval(X, Y, r, r * 0.55, rnPx(RN_AURA_C.core, a));
      for (let j = 0; j < 3; j++) { const q = hash2(s.seed, j, 3) * TAU, l = r + 1 + hash2(s.seed, j, 4) * 2; L.dot(Math.round(X + Math.cos(q) * l), Math.round(Y + Math.sin(q) * l * 0.55), rnPx(RN_AURA_C.core, a)); }
    }
    L.end();
  },

  draw(g, S, front) {
    const A = S.aura; if (!A) return;
    const mine = A.p.filter(q => q.front === front && q.tr.length > 1);
    if (mine.length) {
      // each tongue is a run of soft-edged blots, broad at its root and narrowing to its tip; all the washes go down
      // first and the cores over them, so the tongues run together into one mass the way Artorias's does
      const blobs = [];
      for (const q of mine) {
        // rooted: from the body part out along where it has been to its head; the root narrows just before it lets go
        const root = q.att ? [{ x: q.rx, y: q.ry, u: q.ru }] : [], pinch = q.att ? clamp((q.t - (q.hold - 0.14)) / 0.14, 0, 1) : 0;
        const P = [...root, ...q.tr, q].map(p => rnScr(p.x, p.y, p.u)), f = q.t / q.life, n = P.length;
        // (steady, the tiger's: how far along a point is comes from when it was left, and which beads show from the
        // point's own number, so neither changes when a point is added or the oldest dropped; else the beads swap
        // over every time the strand's trail moves on, and read as flicker)
        const st = A.steady, ids = st ? [...(q.att ? [{ t: 0, n: 0 }] : []), ...q.tr, { t: q.t, n: (q.nT || 0) + 1 }] : null;
        // thick and solid while young; drawn out to a strand as it ages; the strand breaks into beads at the end
        const thin = clamp((f - 0.25) / 0.45, 0, 1), beads = f > 0.72;
        let a = f < 0.6 ? 1 : f < 0.85 ? 0.85 : 0.6;
        for (let j = 0; j < n; j++) {
          const kj = st ? clamp(ids[j].t / Math.max(1e-3, q.t), 0, 1) : j / (n - 1), r0 = q.w * (1 - kj * 0.65) * (q.att && kj < 0.2 ? 1 - pinch * 0.7 * (1 - kj / 0.2) : 1), r = lerp(r0, Math.max(0.7, r0 * 0.45), thin);
          const step = j ? Math.max(1, Math.ceil(Math.hypot(P[j][0] - P[j - 1][0], P[j][1] - P[j - 1][1]) / Math.max(0.8, r))) : 1;
          for (let s2 = 1; s2 <= step; s2++) {
            if (beads && kj > 0.55 && ((st ? ids[j].n : j) * 3 + s2 + Math.floor(q.seed * 7)) % 3) continue;
            const t2 = j ? s2 / step : 1, x = j ? lerp(P[j - 1][0], P[j][0], t2) : P[0][0], y = j ? lerp(P[j - 1][1], P[j][1], t2) : P[0][1];
            blobs.push({ x, y, r: Math.max(0.6, beads ? Math.max(0.9, r) : r), a, f, kj });
          }
        }
      }
      const L = PixLayer.begin(g);
      // the bleed round it, then the ink, then its wet sheen (in front of the body only the bleed, so it never stains it)
      for (const b of blobs) L.oval(b.x, b.y, b.r + 0.9, b.r + 0.9, rnPx(RN_AURA_C.wash, front ? 0.3 : 0.6 * b.a));
      if (!front) {
        for (const b of blobs) L.oval(b.x, b.y, b.r, b.r, rnPx(b.f < 0.6 ? RN_AURA_C.core : RN_AURA_C.deep, b.a));
        for (const b of blobs) if (b.r >= 2 && b.f < 0.55) L.dot(Math.round(b.x - b.r * 0.45), Math.round(b.y - b.r * 0.6), rnPx(RN_AURA_C.sheen, 0.9));
      }
      L.end();
    }
    if (front && (A.d.length || A.f.length)) {
      const L = PixLayer.begin(g), C = rnPx(RN_AURA_C.core, 0.95), W = rnPx(RN_AURA_C.wash, 0.85), Hi = rnPx(RN_AURA_C.pale, 0.9);
      // hanging drops: a neck from the body down to the swelling bulb
      for (const d of A.d) {
        if (d.ax === undefined) continue;
        const k = d.t / d.grow, e = k * k, [X, Y] = rnScr(d.ax, d.ay, d.au).map(Math.round), [, Yb] = rnScr(d.ax, d.ay, d.au - d.hang * e);
        const r = Math.max(0.6, d.r * (0.45 + k * 0.55)), yb = Math.round(Yb);
        if (yb > Y) L.line(X, Y, X, yb, k > 0.6 ? C : W);
        L.oval(X, yb, r * 0.85, r, C);
        if (r > 1.1) L.dot(X - 1, yb - 1, Hi);
      }
      // falling drops, drawn longer the faster they fall
      for (const f of A.f) {
        const [X, Y] = rnScr(f.x, f.y, f.u).map(Math.round), l = Math.min(4, Math.round(-f.vu * 0.006));
        L.line(X, Y - l, X, Y, W); L.oval(X, Y, f.r * 0.7, f.r * 0.8, C);
      }
      L.end();
    }
  },
};

// where each animal's ink comes off it (parts a pose doesn't have are left out)
const rnAuraOk = L => L.filter(e => e[0] && e[0].x !== undefined && e[1] > 0.01);
function rnAuraTiger(J) {
  // (user 2026-12-09 liked the crane's, not the tiger's fat flames) Like the crane: thin strands, each grown out of one
  // part (the withers, the shoulder blades, the loins, the haunches, the back of the neck, the tail, the elbows and
  // hocks), fewer a second for its size, and drips off its chin, belly, joints and inked paws and tail tip
  const lg = [0, 1, 2, 3].map(i => J['lg' + i]).filter(Boolean), t = J.tail || [];
  return {
    at: J.mid || J.root, rate: 0.42, steady: true,
    smoke: rnAuraOk([[J.sho, 2.2, 0, 0.75], [J.mid, 1.8, 0, 0.7], [J.hip, 1.8, 0, 0.7], [J.neckBase, 1.2, 0, 0.6], [J.head, 0.6, 0, 0.5],
      ...t.filter((_, i) => i % 2).map(p => [p, 0.55, 0, 0.5]), ...lg.map(l => [l[1], 0.5, 0, 0.5])]),
    drip: rnAuraOk([[J.belly || J.mid, 2, 2 * AU], [J.chest, 1.4, 2 * AU], [J.jawTip || J.head, 1], ...(t.length ? [[t[t.length - 1], 1.6]] : []), ...lg.map(l => [l[2], 0.6]), ...lg.map(l => [l[3], 0.7])]),
  };
}
function rnAuraCrane(J) {
  const n = J.neck || [], w = [J.wR, J.wL].filter(Boolean), t = J.tail || [];
  return {
    at: J.O || J.root,
    smoke: rnAuraOk([[J.chest, 2.2], [J.O, 3], [J.hips, 2.6], ...n.slice(0, 2).map(p => [p, 0.5]), ...w.flatMap(a => [[a[1], 1.4], [a[2], 1.2], [a[3], 0.8]]), ...t.map(p => [p, 1, 0, 0.7])]),
    drip: rnAuraOk([[J.O, 1.6, 7.5 * AU], [J.chest, 1.2, 5 * AU], [J.head, 0.8, 1.5 * AU], ...w.flatMap(a => [[a[2], 1 * (J.open || 0)], [a[3], 1.6 * (J.open || 0)]]), ...(t.length ? [[t[t.length - 1], 1.4]] : []), ...[J.l0, J.l1].filter(Boolean).map(l => [l[1], 0.8])]),
  };
}

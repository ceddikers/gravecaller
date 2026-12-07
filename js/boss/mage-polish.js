'use strict';
// The Archmage's animation polish suite (tools/ only). One layer between his key poses and his rig, so every movement
// gets the same treatment without retyping fifty timelines (rules: sprite-library/GUIDE.md section 5):
//   - strikes found: any stretch between two keys where a hand moves fast
//   - anticipation: before each strike a short pull the other way, the body sinking and turning against it; skipped where
//     the move already winds up that way
//   - snap and impact hold: the strike itself is played a little faster and its end held a beat, so the hit freezes
//     mid-cut (the damage times never move: the hold sits on the key the effects are timed to)
//   - follow-through: hands and body carry on past the strike and settle back
//   - weight: a heavy strike drops the hips and leans into it; big arm moves pull the shoulders round
// sheet.html?...&raw=1 turns it off, to compare. &audit=1 prints what it found for every movement.

const MGP_Q = new URLSearchParams(/tools\/mage/.test(location.pathname) ? location.search : ''), MGP_ON = !MGP_Q.has('raw');
const MGP = {
  fast: 260,        // art px a second: a hand moving faster than this between two keys is a strike
  minMove: 14,      // and it must travel at least this far
  pre: 0.2,         // anticipation, at most this long before the strike
  pull: 0.22,       // how far back it pulls, as a share of the strike's travel (capped)
  pullMax: 12,
  hold: 0.045,      // the impact hold, either side of the strike's end key
  after: 0.32,      // follow-through, this long after
  over: 0.18, overMax: 10,
  shudder: 0.2,     // the jolt through the body on impact, this long
};

const mgpV = (a, b) => ({ f: b.f - a.f, s: b.s - a.s, u: b.u - a.u });
const mgpLen = v => Math.hypot(v.f, v.s, v.u);

// the strikes in a movement: [{ t0, t1, hand, d (travel), len, prevDot }]
function mgpStrikes(A) {
  if (A.mgp) return A.mgp;
  const out = [];
  if (!A.keys || A.pose) return (A.mgp = { strikes: out, warp: null });
  const K = A.keys, F = mgFulls(A);
  for (let i = 0; i < K.length - 1; i++) {
    const gap = K[i + 1].t - K[i].t; if (gap <= 0.04) continue;
    let best = null;
    for (const h of ['hR', 'hL']) {
      const a = F[i][h], b = F[i + 1][h]; if (!a || !b) continue;
      const d = mgpV(a, b), len = mgpLen(d), sp = len / gap;
      if (len >= MGP.minMove && sp >= MGP.fast && (!best || sp > best.sp)) best = { h, d, len, sp };
    }
    if (!best) {
      // a cast beat: the staff swung hard, the body dropped, or the runes flaring up all at once
      const A0 = F[i], B0 = F[i + 1], dang = Math.hypot((B0.wp || 0) - (A0.wp || 0), (B0.wy || 0) - (A0.wy || 0)) / gap;
      const dcr = ((B0.crouch || 0) - (A0.crouch || 0)) / gap, dhot = ((B0.hot || 0) - (A0.hot || 0)) / gap;
      if (gap <= 0.45 && (dang > 3.5 || Math.abs(dcr) > 14 || dhot > 3)) {
        const prevGap = i > 0 ? K[i].t - K[i - 1].t : 0.3;
        out.push({ i, t0: K[i].t, t1: K[i + 1].t, gap, cast: true, down: dcr > 0, why: dang > 3.5 ? 'staff' : Math.abs(dcr) > 14 ? 'drop' : 'flare', prevGap, prevDot: 0, len: 0, sp: 0 });
      }
      continue;
    }
    // does the move already wind up the other way just before?
    let prevDot = 0;
    if (i > 0) { const a = F[i - 1][best.h], b = F[i][best.h]; if (a && b) { const p = mgpV(a, b), pl = mgpLen(p); if (pl > 3) prevDot = (p.f * best.d.f + p.s * best.d.s + p.u * best.d.u) / (pl * best.len); } }
    const prevGap = i > 0 ? K[i].t - K[i - 1].t : 0.3;
    out.push({ i, t0: K[i].t, t1: K[i + 1].t, gap, hand: best.h, d: best.d, len: best.len, sp: best.sp, prevDot, prevGap });
  }
  // a slow spell with no sharp beat: the moment the runes first blaze up is its release
  if (!out.length) {
    for (let i = 1; i < K.length; i++) {
      const h0 = F[i - 1].hot || 0, h1 = F[i].hot || 0;
      if (h1 >= 0.8 && h1 - h0 >= 0.3) { const gap = K[i].t - K[i - 1].t; out.push({ i: i - 1, t0: K[i - 1].t, t1: K[i].t, gap, cast: true, down: ((F[i].crouch || 0) - (F[i - 1].crouch || 0)) > 0.5, why: 'blaze', prevGap: i > 1 ? K[i - 1].t - K[i - 2].t : 0.3, prevDot: 0, len: 0, sp: 0, slow: true }); break; }
    }
  }
  // time warp for the snap and hold: each strike's travel ends a little early and the end pose is held across its key
  const W = out.filter(s => s.gap > MGP.hold * 3 && !s.slow).map(s => ({ a: s.t0, b: s.t1 - MGP.hold, c: s.t1 + MGP.hold, d: Math.min(s.t1 + MGP.hold + 0.25, s.t1 + (K[s.i + 2] ? K[s.i + 2].t - s.t1 : 0.3)) }));
  return (A.mgp = { strikes: out, warp: W });
}
// the warped time: inside a strike, [a,b] plays the whole travel (t0..t1), [b,c] holds t1, [c,d] eases back to real time
function mgpWarp(W, t) {
  for (const w of W) {
    if (t < w.a || t > w.d) continue;
    const t1 = w.b + MGP.hold;   // the strike's end key
    if (t <= w.b) return w.a + (t - w.a) * (t1 - w.a) / (w.b - w.a);
    if (t <= w.c) return t1;
    return t1 + (t - w.c) * (w.d - t1) / (w.d - w.c);
  }
  return t;
}
const mgpBump = x => (x <= 0 || x >= 1 ? 0 : Math.sin(Math.PI * x));
// anticipation: rises slowly, held, released at once as the strike starts
const mgpGather = x => (x <= 0 || x >= 1 ? 0 : x < 0.7 ? smooth(x / 0.7) : 1 - (x - 0.7) / 0.3 * 0.15);
// follow-through: quick out past the end, slow settle
const mgpFollow = x => (x <= 0 || x >= 1 ? 0 : x < 0.22 ? smooth(x / 0.22) : 1 - smooth((x - 0.22) / 0.78));

function mgpApply(A, t, P) {
  const S = mgpStrikes(A).strikes; if (!S.length) return P;
  const two = (A.form || 1) >= 2;
  for (const s of S) {
    if (s.cast) { mgpCast(s, t, P, two); continue; }
    const n = { f: s.d.f / s.len, s: s.d.s / s.len, u: s.d.u / s.len };
    // anticipation (not where the move already pulls back, nor right after another strike)
    const pre = Math.min(MGP.pre, s.prevGap * 0.7);
    if (s.prevDot > -0.35 && pre > 0.06 && t > s.t0 - pre && t < s.t0 + 0.02) {
      const g = mgpGather((t - (s.t0 - pre)) / (pre + 0.02)), k = Math.min(MGP.pullMax, s.len * MGP.pull) * g, h = P[s.hand];
      if (h) P[s.hand] = { f: h.f - n.f * k, s: h.s - n.s * k, u: h.u - n.u * k * 0.7 };
      P.crouch = (P.crouch || 0) + (two ? 2.2 : 1.3) * g;
      if (typeof P.lean === 'number') P.lean -= n.f * 0.05 * g;
      if (typeof P.twist === 'number') P.twist -= n.s * 0.07 * g;
    }
    // follow-through and weight
    if (t > s.t1 && t < s.t1 + MGP.after) {
      const g = mgpFollow((t - s.t1) / MGP.after), k = Math.min(MGP.overMax, s.len * MGP.over) * g, h = P[s.hand];
      if (h) P[s.hand] = { f: h.f + n.f * k, s: h.s + n.s * k, u: h.u + n.u * k * 0.6 };
      if (typeof P.lean === 'number') P.lean += Math.max(0, n.f) * 0.05 * g - Math.max(0, n.u) * 0.03 * g;
      // a downward blow drops the hips into it
      if (n.u < -0.3) P.crouch = (P.crouch || 0) + (two ? 3 : 1.8) * (-n.u) * g;
      if (typeof P.twist === 'number') P.twist += n.s * 0.05 * g;
    }
  }
  mgpShudder(S, t, P, two);
  return P;
}
// the jolt of an impact: a quick shake down through the body that dies away
function mgpShudder(S, t, P, two) {
  for (const s of S) {
    if (s.slow || (s.cast && !s.down && s.why !== 'staff')) continue;
    const x = (t - s.t1) / MGP.shudder; if (x <= 0 || x >= 1) continue;
    const k = (1 - x) * (1 - x), w = Math.sin(x * Math.PI * 5);
    P.crouch = (P.crouch || 0) + w * k * (two ? 1.6 : 1.1);
    if (typeof P.tilt === 'number') P.tilt += w * k * 0.025;
    if (typeof P.head === 'number') P.head -= Math.abs(w) * k * 0.05;
  }
}

// a cast beat: gather in (sink, head down, the shoulders drawn up) and then the release throws him back a little,
// head up, before he settles
function mgpCast(s, t, P, two) {
  const pre = Math.min(0.24, s.prevGap * 0.7);
  if (pre > 0.06 && t > s.t0 - pre && t < s.t0 + 0.02) {
    const g = mgpGather((t - (s.t0 - pre)) / (pre + 0.02));
    P.crouch = (P.crouch || 0) + (two ? 2.4 : 1.5) * g;
    if (typeof P.head === 'number') P.head -= 0.08 * g;
    if (typeof P.shrug === 'number') P.shrug += 0.5 * g;
    if (typeof P.lean === 'number') P.lean += 0.03 * g;
  }
  if (t > s.t1 && t < s.t1 + MGP.after * 1.2) {
    const g = mgpFollow((t - s.t1) / (MGP.after * 1.2));
    if (typeof P.lean === 'number') P.lean -= (s.down ? -0.03 : 0.05) * g;
    if (typeof P.head === 'number') P.head += (s.down ? -0.04 : 0.07) * g;
    P.crouch = (P.crouch || 0) + (s.down ? (two ? 2.5 : 1.6) : -0.8) * g;
    for (const k of ['hR', 'hL']) if (P[k]) P[k] = { ...P[k], u: P[k].u + (s.down ? -2 : 2) * g };
  }
}

if (MGP_ON) {
  // the body's springs (mg-body.js), stiffer through a strike and its hold
  MgBody.prototype.loosen = function (P, dt) {
    const S = this.spr, two = this.form >= 2, go = (n, x, k, z) => { const q = S[n] || (S[n] = { x, v: 0 }), c = 2 * z * Math.sqrt(k); q.v += ((x - q.x) * k - q.v * c) * dt; q.x += q.v * dt; return q.x; };
    const f = (two ? 1.8 : 0.8) * (this.mgpSnap ? 3.2 : 1);
    for (const [n, k] of [['lean', 70], ['twist', 60], ['side', 60], ['tilt', 60], ['head', 60], ['turn', 60], ['shrug', 80], ['hips', 70], ['hyaw', 60], ['shift', 80], ['crouch', 110]]) if (typeof P[n] === 'number') P[n] = go(n, P[n], k * f, 0.5);
    for (const k of ['hR', 'hL']) { const h = P[k]; if (h) P[k] = { f: go(k + 'f', h.f, 200 * f, 0.75), s: go(k + 's', h.s, 200 * f, 0.75), u: go(k + 'u', h.u, 200 * f, 0.75) }; }
  };
  const s0 = MgBody.prototype.sample;
  MgBody.prototype.sample = function (t) {
    const A = this.act, M = A && !A.pose && A.keys ? mgpStrikes(A) : null;
    const tw = M && M.warp && M.warp.length ? mgpWarp(M.warp, t) : t;
    this.mgpSnap = !!(M && M.strikes.some(s => !s.slow && t > s.t0 - 0.02 && t < s.t1 + MGP.hold + 0.06));
    const P = s0.call(this, tw);
    return M ? mgpApply(A, t, P) : P;
  };
}

// the audit: every movement, its strikes and what was done to them
if (MGP_Q.has('audit')) {
  setTimeout(() => {
    const rows = [];
    for (const [id, A] of Object.entries(MG_ACTS)) {
      if (!A.keys || A.pose) continue;
      let S; try { S = mgpStrikes(A).strikes; } catch (e) { rows.push(id + ' ERR ' + e.message); continue; }
      let bad = 0; const fake = { act: A };
      for (let t = 0; t <= (A.loop || A.dur || 3); t += 0.01) { const P = MgBody.prototype.sample.call(fake, t); for (const k in P) { const v = P[k]; if ((typeof v === 'number' && !isFinite(v)) || (v && v.f !== undefined && !(isFinite(v.f) && isFinite(v.s) && isFinite(v.u)))) bad++; } }
      if (bad) rows.push(id + ' NAN x' + bad);
      rows.push(id + ' f' + (A.form || 1) + ' beats=' + S.length + ' ' + S.map(s => s.cast ? `[${s.t0.toFixed(2)}-${s.t1.toFixed(2)} cast:${s.why}]` : `[${s.t0.toFixed(2)}-${s.t1.toFixed(2)} ${s.hand} ${Math.round(s.sp)}/s ${s.prevDot < -0.35 ? 'wound' : 'pull'}]`).join(' '));
    }
    for (const r of rows) console.error('AUDIT ' + r);
  }, 500);
}

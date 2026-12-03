'use strict';
// 3D characters, driven by the rigs' solved joints (rig/biped.js, rig/quad.js).
//
// Limbs, torsos, heads and tails are smooth tubes: a curve through the joints with a radius at each,
// rebuilt every frame, so a knee or an elbow bends smoothly and nothing stretches (the rig keeps
// the distances between joints fixed). Smaller parts are simple solids placed between joints.
// Toon shading with a rim light; every part has an ink outline (an inverted hull: a copy pushed out
// along its normals and drawn back faces only). Each body is merged into one mesh per material
// every frame (bake), so it costs a dozen draw calls, not hundreds.
//
// World mapping: three X = ground x, three Y = height u, three Z = ground y.

const T3 = p => new THREE.Vector3(p.x, p.u, p.y);
const _v1 = new THREE.Vector3(), _v2 = new THREE.Vector3(), _v3 = new THREE.Vector3(), _q = new THREE.Quaternion();
const _m4 = new THREE.Matrix4(), _Y = new THREE.Vector3(0, 1, 0);
const GEO = {};   // shared geometry by key

let TOON_GRAD = null;
function toonGrad() {
  if (!TOON_GRAD) {
    TOON_GRAD = new THREE.DataTexture(new Uint8Array([70, 125, 190, 255]), 4, 1, THREE.RedFormat);
    TOON_GRAD.minFilter = TOON_GRAD.magFilter = THREE.NearestFilter;
    TOON_GRAD.needsUpdate = true;
  }
  return TOON_GRAD;
}

// Rim light: an anime-style hard edge of light along the silhouette, on the side facing the back
// light. The camera's view space is the world (see R3.aim), so these are world directions:
// toward the viewer, and toward the back light.
const RIM = {
  view: { value: new THREE.Vector3(0, 0.53, 0.85).normalize() },
  dir: { value: new THREE.Vector3(0.22, 0.55, -0.8).normalize() },
};
function addRim(m, color, amount) {
  m.userData.rim = { color: { value: new THREE.Color(color) }, amt: { value: amount } };
  m.onBeforeCompile = sh => {
    sh.uniforms.rimView = RIM.view; sh.uniforms.rimDir = RIM.dir;
    sh.uniforms.rimColor = m.userData.rim.color; sh.uniforms.rimAmt = m.userData.rim.amt;
    sh.fragmentShader = 'uniform vec3 rimView; uniform vec3 rimDir; uniform vec3 rimColor; uniform float rimAmt;\n' +
      sh.fragmentShader.replace('#include <opaque_fragment>', `
        vec3 rn = normalize(normal);
        float rimF = 1.0 - clamp(dot(rn, rimView), 0.0, 1.0);
        float rimS = smoothstep(0.52, 0.72, rimF) * clamp(dot(rn, rimDir) + 0.35, 0.0, 1.0);
        outgoingLight += rimColor * rimS * rimAmt;
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'rim';
}

function geo(key, make) { return GEO[key] || (GEO[key] = make()); }
const cylGeo = (r0, r1, seg = 6) => geo(`c${r0.toFixed(2)}_${r1.toFixed(2)}_${seg}`, () => new THREE.CylinderGeometry(r1, r0, 1, seg, 1));
const ballGeo = (seg = 1) => geo('b' + seg, () => new THREE.SphereGeometry(1, [8, 12, 18, 24][seg], [6, 8, 12, 16][seg]));
const coneGeo = (seg = 5) => geo('k' + seg, () => new THREE.ConeGeometry(1, 1, seg, 1));
const boxGeo = () => geo('box', () => new THREE.BoxGeometry(1, 1, 1));
// unit shapes for shape(): radius 1, height 1, centred
const torsoGeo = () => geo('torso', () => new THREE.CylinderGeometry(1, 0.62, 1, 8, 2));
const prismGeo = () => geo('prism4', () => new THREE.CylinderGeometry(1, 1, 1, 4, 1));
const tipGeo = () => geo('tip4', () => new THREE.ConeGeometry(1, 1, 4, 1));
const collarGeo = () => geo('collar', () => new THREE.CylinderGeometry(1.25, 0.9, 1, 9, 1, true, 1.25 * Math.PI, 1.5 * Math.PI));

// ---------------------------------------------------------------- smooth tubes

const TUBE_IDX = {};
function tubeIndex(rings, sides) {
  const k = rings + '_' + sides;
  if (TUBE_IDX[k]) return TUBE_IDX[k];
  const idx = [];
  for (let r = 0; r < rings - 1; r++) {
    for (let s = 0; s < sides; s++) {
      const a = r * sides + s, b = r * sides + (s + 1) % sides, c = a + sides, d = b + sides;
      idx.push(a, b, c, b, d, c);
    }
  }
  return (TUBE_IDX[k] = new THREE.BufferAttribute(new Uint16Array(idx), 1));
}

// Ring scratch space (centre, tangent, frame, radii, cap info), grown as needed; no allocation per
// frame. Rings are built along a uniform Catmull-Rom curve through the points (three space x, u, y).
const TR = { n: 0 };
function trEnsure(n) {
  if (TR.n >= n) return;
  for (const k of ['cx', 'cy', 'cz', 'tx', 'ty', 'tz', 'nx', 'ny', 'nz', 'bx', 'by', 'bz', 'rx', 'ry', 'cl', 'dir']) TR[k] = new Float32Array(n);
  TR.n = n;
}
const TRIG = {};
function trig(sides) {
  if (TRIG[sides]) return TRIG[sides];
  const c = new Float32Array(sides), s = new Float32Array(sides);
  for (let i = 0; i < sides; i++) { c[i] = Math.cos(i / sides * Math.PI * 2); s[i] = Math.sin(i / sides * Math.PI * 2); }
  return (TRIG[sides] = { c, s });
}

function fillTube(pos, nor, ink, w, P, RX, RY, SIDE, per, sides, cap) {
  const n = P.length, body = (n - 1) * per + 1, total = body + cap * 2;
  trEnsure(total);
  const T = TR, multi = Array.isArray(SIDE);
  let lnx = 1, lny = 0, lnz = 0;
  for (let k = 0; k < body; k++) {
    const t = Math.min(n - 1 - 1e-6, k / per), i = Math.min(n - 2, t | 0), f = t - i, f2 = f * f, f3 = f2 * f;
    const p1 = P[i], p2 = P[i + 1], p0 = i > 0 ? P[i - 1] : null, p3 = i + 2 < n ? P[i + 2] : null;
    // x (three x = rig x), y (three y = rig u), z (three z = rig y)
    const a0 = p0 ? p0.x : 2 * p1.x - p2.x, a3 = p3 ? p3.x : 2 * p2.x - p1.x;
    const b0 = p0 ? p0.u : 2 * p1.u - p2.u, b3 = p3 ? p3.u : 2 * p2.u - p1.u;
    const c0 = p0 ? p0.y : 2 * p1.y - p2.y, c3 = p3 ? p3.y : 2 * p2.y - p1.y;
    const j = cap + k;
    const cr = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * f + (2 * a - 5 * b + 4 * c - d) * f2 + (-a + 3 * b - 3 * c + d) * f3);
    const dr = (a, b, c, d) => 0.5 * ((-a + c) + 2 * (2 * a - 5 * b + 4 * c - d) * f + 3 * (-a + 3 * b - 3 * c + d) * f2);
    T.cx[j] = cr(a0, p1.x, p2.x, a3); T.cy[j] = cr(b0, p1.u, p2.u, b3); T.cz[j] = cr(c0, p1.y, p2.y, c3);
    let tx = dr(a0, p1.x, p2.x, a3), ty = dr(b0, p1.u, p2.u, b3), tz = dr(c0, p1.y, p2.y, c3);
    let l = Math.sqrt(tx * tx + ty * ty + tz * tz) || 1; tx /= l; ty /= l; tz /= l;
    // the frame: N is the side direction made square to the tube, B = T × N
    let sx, sy, sz;
    if (multi) {
      const A = SIDE[i], Bs = SIDE[Math.min(SIDE.length - 1, i + 1)];
      sx = A.x + (Bs.x - A.x) * f; sy = A.u + (Bs.u - A.u) * f; sz = A.y + (Bs.y - A.y) * f;
    } else { sx = SIDE.x; sy = SIDE.u; sz = SIDE.y; }
    const d = sx * tx + sy * ty + sz * tz;
    let nx = sx - tx * d, ny = sy - ty * d, nz = sz - tz * d;
    l = Math.sqrt(nx * nx + ny * ny + nz * nz);
    if (l < 1e-4) { nx = lnx; ny = lny; nz = lnz; } else { nx /= l; ny /= l; nz /= l; }
    lnx = nx; lny = ny; lnz = nz;
    T.tx[j] = tx; T.ty[j] = ty; T.tz[j] = tz; T.nx[j] = nx; T.ny[j] = ny; T.nz[j] = nz;
    T.bx[j] = ty * nz - tz * ny; T.by[j] = tz * nx - tx * nz; T.bz[j] = tx * ny - ty * nx;
    const sf = f * f * (3 - 2 * f);
    T.rx[j] = RX[i] + (RX[i + 1] - RX[i]) * sf; T.ry[j] = RY[i] + (RY[i + 1] - RY[i]) * sf;
    T.dir[j] = 0; T.cl[j] = 0;
  }
  // rounded ends: rings closing in to a point beyond each end
  for (const [src, dir] of [[cap, -1], [cap + body - 1, 1]]) {
    for (let k = 1; k <= cap; k++) {
      const j = dir < 0 ? cap - k : cap + body - 1 + k;
      const a = k / cap * Math.PI / 2, rx = T.rx[src], ry = T.ry[src], len = Math.min(rx, ry) * 0.85 * Math.sin(a) * dir;
      T.cx[j] = T.cx[src] + T.tx[src] * len; T.cy[j] = T.cy[src] + T.ty[src] * len; T.cz[j] = T.cz[src] + T.tz[src] * len;
      for (const q of ['tx', 'ty', 'tz', 'nx', 'ny', 'nz', 'bx', 'by', 'bz']) T[q][j] = T[q][src];
      T.rx[j] = rx * Math.cos(a) + 0.01; T.ry[j] = ry * Math.cos(a) + 0.01;
      T.dir[j] = dir; T.cl[j] = Math.sin(a);
    }
  }
  const { c: CS, s: SN } = trig(sides);
  let o = 0;
  for (let j = 0; j < total; j++) {
    const cx = T.cx[j], cy = T.cy[j], cz = T.cz[j], rx = T.rx[j], ry = T.ry[j];
    const Nx = T.nx[j], Ny = T.ny[j], Nz = T.nz[j], Bx = T.bx[j], By = T.by[j], Bz = T.bz[j];
    const dir = T.dir[j], tip = dir ? T.cl[j] * 1.3 * dir : 0, iw = dir ? w * 1.1 : w;
    for (let s = 0; s < sides; s++) {
      const cs = CS[s], sn = SN[s], ex = cs * rx, ey = sn * ry;
      const px = cx + Nx * ex + Bx * ey, py = cy + Ny * ex + By * ey, pz = cz + Nz * ex + Bz * ey;
      pos[o] = px; pos[o + 1] = py; pos[o + 2] = pz;
      // the ellipse's outward normal, tipped along the tube in the rounded ends
      let nx = Nx * cs * ry + Bx * sn * rx, ny = Ny * cs * ry + By * sn * rx, nz = Nz * cs * ry + Bz * sn * rx;
      let l = 1 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1); nx *= l; ny *= l; nz *= l;
      if (dir) {
        nx += T.tx[j] * tip; ny += T.ty[j] * tip; nz += T.tz[j] * tip;
        l = 1 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1); nx *= l; ny *= l; nz *= l;
      }
      nor[o] = nx; nor[o + 1] = ny; nor[o + 2] = nz;
      if (ink) { ink[o] = px + nx * iw; ink[o + 1] = py + ny * iw; ink[o + 2] = pz + nz * iw; }
      o += 3;
    }
  }
}

// A body's set of pieces: owns its materials (so one body can flash or fade alone) and its ink.
class Body3 {
  constructor(pal, inkW) {
    this.group = new THREE.Group();   // what is drawn: the pieces merged, one mesh per material
    this.parts = new THREE.Group();   // the pieces, posed each frame but never drawn themselves
    this.pal = pal; this.inkW = inkW;
    this.mats = {}; this.list = [];
    this.ink = new THREE.MeshBasicMaterial({ color: pal.ink, side: THREE.BackSide });
    this.tint = null; this.opacity = 1;
  }
  mat(name) {
    if (this.mats[name]) return this.mats[name];
    const c = this.pal[name] === undefined ? 0xff00ff : this.pal[name];
    const glow = (this.pal.glow || []).includes(name);
    const m = glow ? new THREE.MeshBasicMaterial({ color: c })
      : new THREE.MeshToonMaterial({ color: c, gradientMap: toonGrad(), emissive: this.pal.emissive || 0x000000 });
    if (!glow && this.pal.rim) addRim(m, this.pal.rim, this.pal.rimAmt || 0.6);
    m.userData.base = c;
    return (this.mats[name] = m);
  }
  mesh(g, mat, ink = true, shadow = true) {
    const m = new THREE.Mesh(g, mat);
    m.castShadow = shadow; m.frustumCulled = false;
    this.parts.add(m);
    let o = null;
    if (ink) { o = new THREE.Mesh(g, this.ink); o.frustumCulled = false; this.parts.add(o); }
    return { m, o };
  }

  // tapered capsule from a to b (radius r0 at a, r1 at b). caps: a ball joint at the far end
  // (true, the default: a chain of limbs shares one ball per joint), at both ends (2), or none.
  // Joint balls have no ink or shadow of their own: the limbs' carry them.
  limb(r0, r1, matName, seg = 6, caps = true) {
    const w = this.inkW, mat = this.mat(matName);
    const ball = () => { const m = new THREE.Mesh(ballGeo(0), mat); m.frustumCulled = false; this.parts.add(m); return m; };
    const p = {
      body: this.mesh(cylGeo(r0, r1, seg), mat, false),
      ink: new THREE.Mesh(cylGeo(r0 + w, r1 + w, seg), this.ink),
      capA: caps === 2 ? ball() : null, capB: caps ? ball() : null,
      r0, r1,
      set(a, b) {
        _v1.set(b.x - a.x, b.u - a.u, b.y - a.y);
        const len = Math.max(0.01, _v1.length());
        _q.setFromUnitVectors(_Y, _v1.multiplyScalar(1 / len));
        for (const m of [this.body.m, this.ink]) {
          m.position.set((a.x + b.x) / 2, (a.u + b.u) / 2, (a.y + b.y) / 2);
          m.quaternion.copy(_q); m.scale.set(1, len, 1);
        }
        if (this.capA) { this.capA.position.set(a.x, a.u, a.y); this.capA.scale.setScalar(r0); }
        if (this.capB) { this.capB.position.set(b.x, b.u, b.y); this.capB.scale.setScalar(r1); }
      },
    };
    p.ink.frustumCulled = false;
    this.parts.add(p.ink);
    return p;
  }

  // ellipsoid at c with radii along the given axes (three vectors): rx along X, ry along Y, rz along Z
  blob(matName, seg = 1) {
    const w = this.inkW, pc = this.mesh(ballGeo(seg), this.mat(matName));
    return {
      set(c, X, Y, Z, rx, ry, rz) {
        _m4.makeBasis(X, Y, Z);
        for (const [m, k] of [[pc.m, 0], [pc.o, w]]) {
          m.position.set(c.x, c.u, c.y);
          m.quaternion.setFromRotationMatrix(_m4);
          m.scale.set(rx + k, ry + k, rz + k);
        }
      },
    };
  }

  // cone from base to tip
  cone(matName, ink = true, seg = 5) {
    const w = this.inkW, pc = this.mesh(coneGeo(seg), this.mat(matName), ink);
    return {
      set(base, tip, r) {
        _v1.set(tip.x - base.x, tip.u - base.u, tip.y - base.y);
        const len = Math.max(0.01, _v1.length());
        _q.setFromUnitVectors(_Y, _v1.multiplyScalar(1 / len));
        pc.m.position.set((base.x + tip.x) / 2, (base.u + tip.u) / 2, (base.y + tip.y) / 2);
        pc.m.quaternion.copy(_q); pc.m.scale.set(r, len, r);
        if (pc.o) { pc.o.position.copy(pc.m.position); pc.o.quaternion.copy(_q); pc.o.scale.set(r + w, len + w * 1.5, r + w); }
      },
    };
  }

  // box centred at c, oriented by a basis, sized sx, sy, sz
  box(matName, ink = true) {
    const w = this.inkW, pc = this.mesh(boxGeo(), this.mat(matName), ink);
    return {
      set(c, X, Y, Z, sx, sy, sz) {
        _m4.makeBasis(X, Y, Z);
        pc.m.position.set(c.x, c.u, c.y); pc.m.quaternion.setFromRotationMatrix(_m4); pc.m.scale.set(sx, sy, sz);
        if (pc.o) { pc.o.position.copy(pc.m.position); pc.o.quaternion.copy(pc.m.quaternion); pc.o.scale.set(sx + w * 2, sy + w * 2, sz + w * 2); }
      },
    };
  }

  // Any unit shape (radius 1, height 1, centred) stood between a and b, its X along `side` (made
  // square to a→b): sx and sz are its half-widths across and through. len stretches past b.
  shape(g, matName, ink = true, shadow = true) {
    const w = this.inkW, mat = typeof matName === 'string' ? this.mat(matName) : matName;
    const pc = this.mesh(g, mat, ink, shadow);
    const Yv = new THREE.Vector3(), Xv = new THREE.Vector3(), Zv = new THREE.Vector3();
    return {
      m: pc.m,
      set(a, b, side, sx, sz, len = 1) {
        Yv.set(b.x - a.x, b.u - a.u, b.y - a.y);
        const L = Math.max(0.01, Yv.length()); Yv.multiplyScalar(1 / L);
        Xv.set(side.x, side.u, side.y);
        Xv.addScaledVector(Yv, -Xv.dot(Yv));
        if (Xv.lengthSq() < 1e-6) Xv.set(1, 0, 0).addScaledVector(Yv, -Yv.x);
        Xv.normalize();
        Zv.crossVectors(Xv, Yv);
        _m4.makeBasis(Xv, Yv, Zv);
        const c = lerpP(a, b, 0.5 * len);
        pc.m.position.set(c.x, c.u, c.y); pc.m.quaternion.setFromRotationMatrix(_m4); pc.m.scale.set(sx, L * len, sz);
        if (pc.o) { pc.o.position.copy(pc.m.position); pc.o.quaternion.copy(pc.m.quaternion); pc.o.scale.set(sx + w, L * len + w * 1.2, sz + w); }
      },
    };
  }

  // a flat panel (cloth) from a to b, its width along `side`
  panel(matName) {
    const sh = this.shape(boxGeo(), matName);
    return { set: (a, b, side, w, th, len = 1) => sh.set(a, b, side, w, th, len) };
  }

  // A smooth tube through a list of points (a curve through them, so it bends smoothly at each
  // joint instead of meeting at a seam), elliptical in section, tapering between the radii given
  // at each point, with rounded ends. Rebuilt in world space every frame; bake() merges it.
  //   set(P, RX, RY, SIDE): P points {x, y, u}; RX widths (along SIDE), RY depths; SIDE one
  //   direction or one per point (lets a torso twist from hips to chest).
  // o: per (rings per span), sides, cap (rings in each rounded end), ink, shadow
  tube(matName, n, o = {}) {
    const per = o.per || 4, sides = o.sides || 12, cap = o.cap === undefined ? 3 : o.cap;
    const rings = (n - 1) * per + 1 + cap * 2, nv = rings * sides;
    const mat = typeof matName === 'string' ? this.mat(matName) : matName;
    const mk = () => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(nv * 3), 3));
      g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nv * 3), 3));
      g.setIndex(tubeIndex(rings, sides));
      return g;
    };
    const body = new THREE.Mesh(mk(), mat);
    body.castShadow = o.shadow !== false; body.frustumCulled = false; body.userData.direct = true;
    this.parts.add(body);
    let ink = null;
    if (o.ink !== false) { ink = new THREE.Mesh(mk(), this.ink); ink.frustumCulled = false; ink.userData.direct = true; this.parts.add(ink); }
    const w = this.inkW;
    return {
      set(P, RX, RY, SIDE) {
        fillTube(body.geometry.attributes.position.array, body.geometry.attributes.normal.array,
          ink && ink.geometry.attributes.position.array, w, P, RX, RY || RX, SIDE, per, sides, cap);
      },
    };
  }

  // Merge every piece into one mesh per material, in world space. A body is then a dozen or so
  // draw calls instead of a few hundred; the vertex work is cheap next to that.
  bake() {
    if (!this.buckets) {
      const map = new Map();
      for (const m of this.parts.children) {
        let b = map.get(m.material);
        if (!b) map.set(m.material, b = { mat: m.material, list: [] });
        b.list.push(m);
      }
      this.buckets = [...map.values()].map(b => {
        let nv = 0, ni = 0;
        for (const m of b.list) { const g = m.geometry; nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
        const pos = new Float32Array(nv * 3), lit = !b.mat.isMeshBasicMaterial, nor = lit ? new Float32Array(nv * 3) : null;
        const idx = nv < 65536 ? new Uint16Array(ni) : new Uint32Array(ni);
        let vo = 0, io = 0;
        for (const m of b.list) {
          const g = m.geometry, c = g.attributes.position.count;
          if (g.index) for (let i = 0; i < g.index.count; i++) idx[io++] = g.index.array[i] + vo;
          else for (let i = 0; i < c; i++) idx[io++] = i + vo;
          vo += c;
        }
        const geo = new THREE.BufferGeometry();
        const pa = new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage);
        geo.setAttribute('position', pa);
        let na = null;
        if (nor) { na = new THREE.BufferAttribute(nor, 3).setUsage(THREE.DynamicDrawUsage); geo.setAttribute('normal', na); }
        geo.setIndex(new THREE.BufferAttribute(idx, 1));
        const mesh = new THREE.Mesh(geo, b.mat);
        mesh.frustumCulled = false;
        mesh.castShadow = b.list.some(m => m.castShadow);
        this.group.add(mesh);
        // tubes write straight into the merged arrays from now on: point their own arrays there
        let off = 0;
        for (const m of b.list) {
          const c = m.geometry.attributes.position.array.length;
          if (m.userData.direct) {
            pos.set(m.geometry.attributes.position.array, off);
            m.geometry.attributes.position.array = pos.subarray(off, off + c);
            if (nor) { nor.set(m.geometry.attributes.normal.array, off); m.geometry.attributes.normal.array = nor.subarray(off, off + c); }
          }
          off += c;
        }
        return { list: b.list, pos, nor, pa, na };
      });
    }
    const N3 = this._n3 || (this._n3 = new THREE.Matrix3());
    for (const b of this.buckets) {
      const P = b.pos, Nn = b.nor;
      let o = 0;
      for (const m of b.list) {
        if (m.userData.direct) { o += m.geometry.attributes.position.array.length; continue; }
        m.updateMatrix();
        const e = m.matrix.elements, gp = m.geometry.attributes.position.array, c = gp.length;
        if (Nn) {
          N3.getNormalMatrix(m.matrix);
          const n = N3.elements, gn = m.geometry.attributes.normal.array;
          for (let i = 0; i < c; i += 3) {
            const nx = gn[i], ny = gn[i + 1], nz = gn[i + 2];
            const X = n[0] * nx + n[3] * ny + n[6] * nz, Y = n[1] * nx + n[4] * ny + n[7] * nz, Z = n[2] * nx + n[5] * ny + n[8] * nz;
            const l = 1 / (Math.sqrt(X * X + Y * Y + Z * Z) || 1);
            Nn[o + i] = X * l; Nn[o + i + 1] = Y * l; Nn[o + i + 2] = Z * l;
          }
        }
        for (let i = 0; i < c; i += 3) {
          const x = gp[i], y = gp[i + 1], z = gp[i + 2];
          P[o + i] = e[0] * x + e[4] * y + e[8] * z + e[12];
          P[o + i + 1] = e[1] * x + e[5] * y + e[9] * z + e[13];
          P[o + i + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
        }
        o += c;
      }
      b.pa.needsUpdate = true;
      if (b.na) b.na.needsUpdate = true;
    }
  }

  // hit flash (white), counter flash (blue), shade (black) and fading
  // flat: the whole body one colour, ink included (afterimages)
  look(tint, opacity, flat = false) {
    const fade = opacity < 0.999;
    for (const m of [...Object.values(this.mats), this.ink]) {
      m.transparent = fade; m.opacity = opacity; m.depthWrite = !fade;
    }
    const key = tint ? tint.color + tint.a.toFixed(2) + flat : '';
    if (this.tintKey === key) return;
    this.tintKey = key;
    for (const m of Object.values(this.mats)) {
      const base = new THREE.Color(m.userData.base);
      if (tint) base.lerp(new THREE.Color(tint.color), clamp(tint.a, 0, 1));
      m.color.copy(base);
      if (m.emissive) m.emissive.set(flat ? tint.color : this.pal.emissive || 0x000000);
    }
    this.ink.color.set(flat ? tint.color : this.pal.ink);
  }
}

// three vectors from rig directions given as {x, y, u}
const D3 = d => new THREE.Vector3(d.x, d.u, d.y).normalize();
function basisFrom(fwd, up) {
  const Z = fwd.clone().normalize();
  const X = new THREE.Vector3().crossVectors(up, Z).normalize();
  const Y = new THREE.Vector3().crossVectors(Z, X).normalize();
  return { X, Y, Z };
}
const lerpP = (a, b, k) => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, u: a.u + (b.u - a.u) * k });
const addP = (p, d, k) => ({ x: p.x + d.x * k, y: p.y + d.y * k, u: p.u + d.u * k });

// ---------------------------------------------------------------- the hunter

const HUNTER3 = {
  // A. Ink and ember: black coat, pale skin, glowing blue eyes and blade edge, cold blue rim light
  A: {
    ink: 0x05060b, coat: 0x262d44, coatIn: 0x3a2c66, shirt: 0x0d0f17, trim: 0x3c58c8, pants: 0x1c2030, boot: 0x101119,
    glove: 0x181a24, skin: 0xe4c6ac, hair: 0x15171f, scarf: 0x2c3460, grip: 0x1a1412, guard: 0x5a6070, steel: 0x8a94aa,
    edge: 0x8fc0ff, eye: 0x7fe0ff, mouth: 0x5a3a3a, glow: ['edge', 'eye'], rim: 0x6f9cff, rimAmt: 0.75,
  },
  // B. Cel anime: the same hunter in fuller colour, red scarf, warm rim light
  B: {
    ink: 0x14101a, coat: 0x262d44, coatIn: 0x8c2433, shirt: 0x2c2c36, trim: 0x4a76e8, pants: 0x2a2e3c, boot: 0x17171c,
    glove: 0x1d1d24, skin: 0xf2cdb0, hair: 0x1d1d2a, scarf: 0xb8303d, grip: 0x2a1d18, guard: 0x9aa2b6, steel: 0xb7c2d6,
    edge: 0xffffff, eye: 0x2d5fd6, mouth: 0x8a4a4a, glow: ['edge'], rim: 0xfff0dc, rimAmt: 0.6,
  },
};

// hair locks: [base f, s, u, tip f, s, u, radius, bend up] in the head's frame (f forward, s side, u up)
const HAIR = [
  // swept back and up at the crown
  [-3, -4, 5, -11, -6.5, 2.5, 2.8, 1.5], [-3, 4, 5, -11, 6.5, 2.5, 2.8, 1.5], [-4, 0, 6, -13, 0, 4.5, 3, 1.5],
  [-5, -2.5, 3, -12, -3.5, -2, 2.6, 0.8], [-5, 2.5, 3, -12, 3.5, -2, 2.6, 0.8],
  [-1, -5, 6, -6, -9.5, 6.5, 2.6, 1.6], [-1, 5, 6, -6, 9.5, 6.5, 2.6, 1.6], [1, -3, 7, 2, -5, 12, 2.6, 0.6], [1, 3, 7, 2, 5, 12, 2.6, 0.6],
  [0, 0, 7.5, -5, 0, 12.5, 2.8, 1],
  // bangs over the forehead, stopping above the eyes
  [3, -3.4, 5.6, 7.4, -4.8, 1.6, 2.1, 0.8], [3.6, 0.4, 6.2, 8, 1.4, 1.9, 2.2, 0.8], [3, 3.6, 5.6, 7.3, 4.8, 1.4, 2.1, 0.8],
  // locks in front of the ears
  [1, -5.6, 3, 2.4, -6.8, -2, 1.7, 0], [1, 5.6, 3, 2.4, 6.8, -2, 1.7, 0],
];

const AX = { X: new THREE.Vector3(1, 0, 0), Y: new THREE.Vector3(0, 1, 0), Z: new THREE.Vector3(0, 0, 1) };

class Hunter3 {
  constructor(styleKey = 'A') {
    this.style = styleKey;
    const B = this.b = new Body3(HUNTER3[styleKey] || HUNTER3.A, 0.65);
    this.group = B.group;
    this.legs = [0, 1].map(() => ({
      leg: B.tube('pants', 5, { per: 4, sides: 12 }),
      boot: B.tube('boot', 3, { per: 3, sides: 12 }),
      foot: B.tube('boot', 3, { per: 3, sides: 10 }),
    }));
    this.arms = [0, 1].map(() => ({
      sleeve: B.tube('coat', 4, { per: 4, sides: 12 }),
      cuff: B.tube('trim', 2, { per: 2, sides: 12, cap: 1 }),
      pad: B.blob('coat', 2), hand: B.blob('glove', 2), thumb: B.blob('glove', 1),
    }));
    this.torso = B.tube('coat', 6, { per: 4, sides: 16 });
    this.shirt = B.shape(coneGeo(10), 'shirt', false, false);
    this.lapels = [0, 1].map(() => B.tube('coatIn', 3, { per: 3, sides: 6, cap: 1 }));
    this.collar = (() => { const m = B.mat('coat').clone(); m.side = THREE.DoubleSide; B.mats.collar = m; return B.shape(collarGeo(), m, false); })();
    this.belt = B.tube('trim', 2, { per: 1, sides: 16, cap: 1 });
    this.buckle = B.box('guard');
    // the long coat: tails behind riding the cloth chains, two flaps at the front along the thighs
    this.tails = [0, 1].map(() => B.tube('coat', 4, { per: 4, sides: 10, cap: 1 }));
    this.lining = [0, 1].map(() => B.tube('coatIn', 3, { per: 3, sides: 8, cap: 1 }));
    this.flaps = [0, 1].map(() => B.tube('coat', 3, { per: 4, sides: 10, cap: 1 }));
    this.neck = B.tube('skin', 2, { per: 2, sides: 10, cap: 0 });
    this.skull = B.blob('skin', 3);
    this.jaw = B.tube('skin', 3, { per: 4, sides: 14 });
    this.ears = [0, 1].map(() => B.blob('skin', 1));
    this.nose = B.tube('skin', 2, { per: 2, sides: 6, ink: false });
    this.mouth = B.box('mouth', false);
    this.hairCap = B.blob('hair', 3);
    this.hair = HAIR.map(() => B.tube('hair', 3, { per: 3, sides: 7, cap: 2 }));
    this.eyes = [0, 1].map(() => B.blob('eye', 1));
    this.brows = [0, 1].map(() => B.tube('hair', 2, { per: 2, sides: 5, cap: 1, ink: false }));
    this.scarf = B.tube('scarf', 5, { per: 4, sides: 10 });
    this.knot = B.blob('scarf', 2);
    this.grip = B.tube('grip', 2, { per: 2, sides: 8, cap: 1 });
    this.pommel = B.blob('guard', 1);
    this.guard = B.shape(prismGeo(), 'guard');
    this.blade = B.shape(prismGeo(), 'steel');
    this.tip = B.shape(tipGeo(), 'steel');
    this.edges = [0, 1].map(() => B.shape(boxGeo(), 'edge', false, false));
  }

  update(J, o = {}) {
    const B = this.b, UP = { x: 0, y: 0, u: 1 };
    const sideU = { x: -Math.sin(J.aU), y: Math.cos(J.aU), u: 0 }, fwdU = { x: Math.cos(J.aU), y: Math.sin(J.aU), u: 0 };
    const side = { x: -Math.sin(J.aL), y: Math.cos(J.aL), u: 0 }, fwd = { x: Math.cos(J.aL), y: Math.sin(J.aL), u: 0 };
    const sub = (a, b) => ({ x: a.x - b.x, y: a.y - b.y, u: a.u - b.u });
    const unit = d => { const l = Math.hypot(d.x, d.y, d.u) || 1; return { x: d.x / l, y: d.y / l, u: d.u / l }; };

    for (const [i, s] of [[0, 'L'], [1, 'R']]) {
      const sd = i ? 1 : -1;
      // leg: one smooth tube from the hip through the knee, the thigh full, the calf swelling behind
      const L = this.legs[i], hip = J['hip' + s], kn = J['kn' + s], an = J['an' + s], toe = J['toe' + s];
      const shinDir = unit(sub(an, kn)), footDir = unit(sub(toe, an));
      const calf = addP(lerpP(kn, an, 0.3), footDir, -0.8);
      L.leg.set([addP(addP(hip, UP, 3), side, sd * 0.4), lerpP(hip, kn, 0.45), kn, calf, an],
        [5, 4.5, 3.3, 3.4, 2.5], [5, 4.7, 3.4, 3.7, 2.6], side);
      // boot: a cuffed shaft over the shin, then the foot, heel to toe
      L.boot.set([lerpP(kn, an, 0.4), lerpP(kn, an, 0.72), addP(an, UP, -0.6)], [3.9, 3.3, 3.1], [3.9, 3.4, 3.3], side);
      L.foot.set([addP(addP(an, footDir, -2.6), UP, -1.2), addP(lerpP(an, toe, 0.55), UP, -1.3), addP(toe, UP, -1.1)],
        [2.6, 2.9, 2.1], [2.4, 1.8, 1.3], side);
      // arm: sleeve from the shoulder through the elbow, the cuff, a gloved hand
      const A = this.arms[i], sh = J['sh' + s], el = J['el' + s], ha = J['ha' + s];
      const hd = unit(sub(ha, el));
      A.sleeve.set([addP(addP(sh, UP, 0.8), sideU, sd * 0.4), lerpP(sh, el, 0.5), el, lerpP(el, ha, 0.86)], [3.9, 3.4, 2.9, 2.7], [3.9, 3.5, 3.1, 2.8], sideU);
      A.cuff.set([lerpP(el, ha, 0.7), lerpP(el, ha, 0.95)], [3.1, 3.1], [3.2, 3.2], sideU);
      const hb = basisFrom(new THREE.Vector3(hd.x, hd.u, hd.y), _Y.clone());
      A.hand.set(addP(ha, hd, 1.2), hb.X, hb.Y, hb.Z, 2.2, 2.6, 3.1);
      A.thumb.set(addP(addP(ha, { x: hb.Y.x, y: hb.Y.z, u: hb.Y.y }, 1.8), hd, 0.6), hb.X, hb.Y, hb.Z, 1, 1, 1.6);
      const pb = basisFrom(new THREE.Vector3(fwdU.x, 0, fwdU.y), _Y.clone());
      A.pad.set(addP(addP(sh, sideU, sd * 0.4), UP, 1.6), pb.X, pb.Y, pb.Z, 4.6, 3.6, 4.8);
    }

    // torso: one tube from the hips to the neck, narrow at the waist, broad and flat at the shoulders,
    // twisting from the hips' facing to the chest's
    const ch = J.chest, pel = J.pel;
    this.torso.set([addP(pel, UP, -1), addP(pel, UP, 6), lerpP(pel, ch, 0.62), addP(lerpP(pel, ch, 0.86), fwdU, 0.4), addP(ch, UP, 1.5), addP(J.neck, UP, -1)],
      [7.8, 6.9, 8.8, 10.2, 10.6, 3.4], [5.6, 4.9, 5.8, 5.9, 5.2, 3.1], [side, side, sideU, sideU, sideU, sideU]);
    // open coat front: a dark shirt in a V, edged by lapels
    const top = addP(ch, UP, 0.5);
    const chF = (f, s2, u) => addP(addP(addP(top, fwdU, f), sideU, s2), UP, u);
    this.shirt.set(chF(5.2, 0, -0.5), chF(4.6, 0, -16), sideU, 3.6, 0.9);
    for (const [i, sd] of [[0, -1], [1, 1]]) this.lapels[i].set([chF(5.3, sd * 3.9, -0.5), chF(5.6, sd * 2.2, -8), chF(4.9, sd * 0.4, -16)], [0.35, 0.35, 0.3], [0.7, 0.6, 0.45], { x: fwdU.x, y: fwdU.y, u: 0 });
    this.collar.set(addP(J.neck, UP, -3.5), addP(J.neck, UP, 3.8), sideU, 4.4, 4.2);
    this.belt.set([addP(pel, UP, 4.8), addP(pel, UP, 7.4)], [7.5, 7.5], [5.4, 5.4], side);
    const bp = basisFrom(new THREE.Vector3(fwd.x, 0, fwd.y), _Y.clone());
    this.buckle.set(addP(addP(pel, UP, 6.1), fwd, 5.8), bp.X, bp.Y, bp.Z, 3, 2.6, 0.9);
    // coat tails ride the rig's cloth chains; front flaps hang from the waist along each thigh
    [J.tailL, J.tailR].forEach((c, i) => {
      const sd = i ? 1 : -1;
      this.tails[i].set([addP(addP(c[0], UP, 3), side, sd * -1), c[1], c[2], c[3]], [4.6, 4.5, 4.2, 3.7], [0.7, 0.7, 0.7, 0.6], side);
      this.lining[i].set([addP(addP(c[0], fwd, 0.9), UP, 2), addP(c[1], fwd, 0.9), addP(c[2], fwd, 0.9)], [4.1, 4, 3.8], [0.35, 0.35, 0.35], side);
    });
    for (const [i, s] of [[0, 'L'], [1, 'R']]) {
      const sd = i ? 1 : -1, hip = J['hip' + s], kn = J['kn' + s];
      this.flaps[i].set([addP(addP(addP(pel, fwd, 4.2), side, sd * 4.4), UP, 6), addP(addP(lerpP(hip, kn, 0.55), fwd, 3.9), side, sd * 1.4), addP(addP(lerpP(hip, kn, 1.08), fwd, 3), side, sd * 1.2)],
        [3.9, 3.6, 3.3], [0.65, 0.65, 0.6], side);
    }
    this.neck.set([J.neck, addP(J.head, UP, -3)], [2.6, 2.4], [2.6, 2.4], sideU);

    // head: skull, a jaw tapering to the chin, ears, a small nose and mouth, brows, glowing eyes, hair
    const hf = new THREE.Vector3(Math.cos(J.aH), 0, Math.sin(J.aH));
    const hb = basisFrom(hf, _Y.clone());
    const H = (f, s2, u) => ({ x: J.head.x + hb.Z.x * f + hb.X.x * s2 + hb.Y.x * u, y: J.head.y + hb.Z.z * f + hb.X.z * s2 + hb.Y.z * u, u: J.head.u + hb.Z.y * f + hb.X.y * s2 + hb.Y.y * u });
    const hs = { x: hb.X.x, y: hb.X.z, u: hb.X.y };
    this.skull.set(H(-0.3, 0, 0.8), hb.X, hb.Y, hb.Z, 6.1, 6.6, 6.8);
    this.jaw.set([H(-1.4, 0, -0.6), H(1.8, 0, -4.4), H(4.1, 0, -7.9)], [5.7, 4.6, 1.2], [5, 4, 1.1], hs);
    for (const [i, sd] of [[0, -1], [1, 1]]) {
      this.ears[i].set(H(-0.6, sd * 6, -0.4), hb.X, hb.Y, hb.Z, 0.9, 2.2, 1.5);
      this.eyes[i].set(H(5.7, sd * 2.4, 0.4), hb.X, hb.Y, hb.Z, 1.15, 0.55, 0.45);
      this.brows[i].set([H(6.2, sd * 1.2, 2.4), H(5.6, sd * 3.9, 2.9)], [0.45, 0.3], [0.3, 0.25], { x: 0, y: 0, u: 1 });
    }
    this.nose.set([H(6.2, 0, -0.2), H(7.3, 0, -2.5)], [0.5, 0.75], [0.4, 0.6], hs);
    this.mouth.set(H(6.1, 0, -4.9), hb.X, hb.Y, hb.Z, 1.7, 0.32, 0.4);
    this.hairCap.set(H(-2.1, 0, 2.7), hb.X, hb.Y, hb.Z, 6.6, 6.3, 6.6);
    HAIR.forEach((v, i) => {
      const a = H(v[0], v[1], v[2]), t = H(v[3], v[4], v[5]), m = addP(lerpP(a, t, 0.5), UP, v[7]);
      this.hair[i].set([a, m, t], [v[6], v[6] * 0.65, 0.15], [v[6] * 0.8, v[6] * 0.5, 0.12], hs);
    });

    // scarf: a soft band along its cloth chain
    this.scarf.set(J.scarf, [2.8, 2.6, 2.3, 2, 1.6], [1.2, 1.1, 1, 0.9, 0.8], sideU);
    const kb = basisFrom(hf, _Y.clone());
    this.knot.set(J.scarf[0], kb.X, kb.Y, kb.Z, 3, 2.6, 2.6);

    // sword: a diamond-section blade to a point, a cross-guard, a wrapped grip and a pommel
    const sd3 = { x: J.gR.x - J.gL.x, y: J.gR.y - J.gL.y, u: J.gR.u - J.gL.u };
    this.grip.set([J.pommel, J.guard], [1.2, 1.2], [1.2, 1.2], sd3);
    this.pommel.set(J.pommel, AX.X, AX.Y, AX.Z, 1.7, 1.7, 1.7);
    const dir = unit(sub(J.tip, J.guard));
    this.guard.set(addP(J.guard, dir, -0.9), addP(J.guard, dir, 0.9), sd3, 6, 1.4);
    const base = addP(J.guard, dir, 0.8), shoulder = lerpP(J.guard, J.tip, 0.86);
    this.blade.set(base, shoulder, sd3, 1.75, 0.5);
    this.tip.set(shoulder, J.tip, sd3, 1.75, 0.5);
    const sv = unit(sd3);
    for (const [i, k] of [[0, -1], [1, 1]]) this.edges[i].set(addP(base, sv, k * 1.55), addP(shoulder, sv, k * 1.55), sd3, 0.4, 0.55);

    B.look(o.tint || null, o.alpha === undefined ? 1 : o.alpha);
    B.bake();
  }
}

// ---------------------------------------------------------------- four-legged

const QUAD3 = {
  A: {
    foe: { ink: 0x070405, body: 0x4a3d40, fur: 0x3a2f33, dark: 0x231a1c, inner: 0x6a3a3a, mouth: 0x5a1010, fang: 0xece6dc, eye: 0xff4a2a, spike: 0x1a1214, mane: 0x8a7a80, glow: ['eye'], rim: 0xff8a60, rimAmt: 0.45 },
    shadow: { ink: 0x030208, body: 0x221c48, fur: 0x1a153a, dark: 0x100c28, inner: 0x4a34a0, mouth: 0x3a2490, fang: 0xc9c0ff, eye: 0x9db4ff, spike: 0x0c0a22, mane: 0x3a2f8a, emissive: 0x06041a, glow: ['eye'], rim: 0xa890ff, rimAmt: 0.9 },
    boss: { ink: 0x050202, body: 0x3a2925, fur: 0x2c1e1b, dark: 0x170e0c, inner: 0x7a2a1a, mouth: 0x5a1208, fang: 0xf2ece2, eye: 0xffb040, spike: 0x140b0a, mane: 0xb0461e, ember: 0xff6a20, glow: ['eye', 'ember'], rim: 0xff8a3a, rimAmt: 0.6 },
    carcass: { ink: 0x050303, body: 0x4a3c38, fur: 0x3c302c, dark: 0x2a201e, inner: 0x3a2020, mouth: 0x3a0a0a, fang: 0xbdb5a8, eye: 0x111111, spike: 0x2a201e, mane: 0x4a3c38 },
  },
  B: {
    foe: { ink: 0x140f12, body: 0x6a5c60, fur: 0x564a4e, dark: 0x3c3236, inner: 0xa06060, mouth: 0x7a1c22, fang: 0xffffff, eye: 0xffcf3a, spike: 0x2e2428, mane: 0xc9bcc0, glow: ['eye'], rim: 0xfff0e0, rimAmt: 0.45 },
    shadow: { ink: 0x0a0820, body: 0x2e2766, fur: 0x241e54, dark: 0x1a1540, inner: 0x6a54d0, mouth: 0x4a2aa0, fang: 0xe8e0ff, eye: 0xa8c4ff, spike: 0x1a1440, mane: 0x5a4cb0, emissive: 0x160c44, glow: ['eye'], rim: 0xc0b0ff, rimAmt: 0.85 },
    boss: { ink: 0x120a0a, body: 0x4a3434, fur: 0x3a2828, dark: 0x271a1a, inner: 0xa04030, mouth: 0x8a1c12, fang: 0xffffff, eye: 0xffb040, spike: 0x1c1212, mane: 0xd0582a, ember: 0xffa040, glow: ['eye', 'ember'], rim: 0xffc890, rimAmt: 0.55 },
    carcass: { ink: 0x140e0e, body: 0x6a5652, fur: 0x5a4844, dark: 0x3a2c2a, inner: 0x5a3030, mouth: 0x5a1010, fang: 0xe8e0d0, eye: 0x111111, spike: 0x3a2c2a, mane: 0x6a5652 },
  },
};

// o: size, bulk, spikes, mane
class Quad3 {
  constructor(styleKey, kind, o) {
    const st = QUAD3[styleKey] || QUAD3.A;
    const s = o.size;
    this.o = o; this.s = s; this.kind = kind;
    const B = this.b = new Body3(st[kind] || st.foe, 0.5 * Math.sqrt(s));
    this.group = B.group;
    // one smooth body from the rump through the ribs and neck to the back of the head
    this.body = B.tube('body', 7, { per: 3, sides: 14, cap: 2 });
    this.head = B.tube('body', 5, { per: 3, sides: 12, cap: 2 });
    this.jaw = B.tube('body', 3, { per: 2, sides: 8, cap: 2 });
    this.mouth = B.tube('mouth', 2, { per: 2, sides: 8, ink: false });
    this.nose = B.blob('dark', 1);
    this.brow = B.blob('dark', 1);
    this.legs = [0, 1, 2, 3].map(() => ({ leg: B.tube('body', 5, { per: 3, sides: 10, cap: 2 }), paw: B.blob('dark', 1), tuft: B.cone('fur', true, 5) }));
    this.ears = [0, 1].map(() => B.tube('body', 3, { per: 3, sides: 8, cap: 2 }));
    this.earIn = [0, 1].map(() => B.tube('inner', 3, { per: 2, sides: 6, cap: 1, ink: false }));
    this.cheeks = [0, 1].map(() => [0, 1].map(() => B.cone('fur', true, 5)));
    this.eyes = [0, 1].map(() => B.blob('eye', 1));
    this.fangs = [0, 1, 2, 3].map(() => B.cone('fang', false, 6));
    this.tail = B.tube('body', 5, { per: 2, sides: 10, cap: 2 });
    this.tailTip = B.cone('fur', true, 6);
    this.spikes = o.spikes ? [...Array(7)].map(() => B.cone('spike', true, 5)) : [];
    this.backFur = o.spikes ? [] : [...Array(6)].map(() => B.cone('fur', true, 5));
    this.belly = [...Array(4)].map(() => B.cone('fur', true, 5));
    this.ruff = [...Array(o.mane ? 12 : 8)].map(() => B.cone(o.mane ? 'mane' : 'fur', true, 5));
    // the boss: embers glowing in cracks along the flanks
    this.embers = kind === 'boss' || (kind === 'shadow' && o.mane) ? [...Array(6)].map(() => B.box(kind === 'boss' ? 'ember' : 'inner', false)) : [];
  }

  update(J, o = {}) {
    const s = this.s, k = this.o.bulk || 1;
    const F = D3(J.fwd), U = D3(J.up), bb = basisFrom(F, U);
    const side = { x: bb.X.x, y: bb.X.z, u: bb.X.y }, up = J.up, fw = J.fwd;
    // a tapering lock of fur from b, toward d, curling by c
    const lock = (t, b, d, len, r, curl = 0) => t.set(b, addP(addP(b, d, len), up, curl * len * 0.6), r);

    // body: rump, loin, deep ribcage, chest, neck, into the skull
    const hip = J.hip, sho = J.sho;
    const hd = D3({ x: J.nose.x - J.head.x, y: J.nose.y - J.head.y, u: J.nose.u - J.head.u });
    const hf = { x: hd.x, y: hd.z, u: hd.y };
    this.body.set([
      addP(addP(hip, fw, -4.2 * s), up, 0.2 * s),
      addP(hip, up, 0.3 * s),
      addP(lerpP(hip, sho, 0.45), up, 0.2 * s),
      addP(lerpP(hip, sho, 0.78), up, -1.6 * s),
      addP(addP(sho, fw, 1.6 * s), up, -1 * s),
      lerpP(J.neckBase, J.head, 0.5),
      addP(J.head, hf, -1.8 * s),
    ], [3.4 * s * k, 6.2 * s * k, 5 * s * k, 6.8 * s * k, 6 * s * k, 4.3 * s * k, 3.8 * s],
    [3.6 * s, 6.5 * s, 5.2 * s, 8.4 * s, 7.4 * s, 4.8 * s, 4 * s], side);

    // head: skull, brow, a muzzle narrowing to the nose; jaw below; ears with dark insides
    const hb = basisFrom(hd, U), hs = { x: hb.X.x, y: hb.X.z, u: hb.X.y }, hu = { x: hb.Y.x, y: hb.Y.z, u: hb.Y.y };
    const Hd = (f, u) => addP(addP(J.head, hf, f * s), hu, u * s);
    const nl = Math.hypot(J.nose.x - J.head.x, J.nose.y - J.head.y, J.nose.u - J.head.u) / s;
    this.head.set([Hd(-2.4, 0.2), Hd(0.4, 0.3), Hd(3, -0.2), Hd(nl * 0.72, -0.6), addP(J.nose, hu, -0.2 * s)],
      [3.8 * s, 4.7 * s, 3.4 * s, 2.1 * s, 1.15 * s], [4 * s, 4.3 * s, 3.2 * s, 1.9 * s, 1.1 * s], hs);
    this.brow.set(Hd(2.6, 2.3), hb.X, hb.Y, hb.Z, 3.7 * s, 1.1 * s, 1.9 * s);
    this.nose.set(J.nose, hb.X, hb.Y, hb.Z, 1.35 * s, 1.1 * s, 1.2 * s);
    this.jaw.set([addP(J.hinge, hf, -1 * s), lerpP(J.hinge, J.jawTip, 0.5), J.jawTip], [2.4 * s, 1.6 * s, 0.9 * s], [1.6 * s, 1.1 * s, 0.7 * s], hs);
    this.mouth.set([lerpP(J.hinge, J.nose, 0.15), lerpP(J.jawTip, J.nose, 0.4)], [1.1 * s, 0.6 * s], [0.9 * s, 0.5 * s], hs);
    for (const [i, c] of [[0, 'L'], [1, 'R']]) {
      const a = J['ear' + c + 'a'], b = J['ear' + c + 'b'], t = J['ear' + c + 't'], base = lerpP(a, b, 0.5), sd = i ? 1 : -1;
      // flat, pointed ears: wide across, thin front to back
      this.ears[i].set([addP(base, hu, -0.5 * s), lerpP(base, t, 0.5), t], [2.3 * s, 1.6 * s, 0.1], [0.9 * s, 0.7 * s, 0.1], hs);
      this.earIn[i].set([addP(base, hf, 0.7 * s), addP(lerpP(base, t, 0.5), hf, 0.6 * s), addP(lerpP(base, t, 0.85), hf, 0.4 * s)], [1.4 * s, 0.9 * s, 0.1], [0.25 * s, 0.2 * s, 0.1], hs);
      // cheek fur swept back below the ear
      const cb = addP(addP(J.hinge, hs, sd * 2.3 * s), hu, 0.6 * s);
      lock(this.cheeks[i][0], cb, addP({ x: -hf.x * 4.6, y: -hf.y * 4.6, u: -hf.u * 4.6 }, hs, sd * 2.2), s, 1.5 * s, 0.1);
      lock(this.cheeks[i][1], addP(cb, hu, 1.8 * s), addP({ x: -hf.x * 4, y: -hf.y * 4, u: -hf.u * 4 + 2 }, hs, sd * 2.6), s, 1.3 * s, 0.1);
    }
    this.eyes[0].set(J.eyeL, hb.X, hb.Y, hb.Z, 0.95 * s, 0.55 * s, 0.75 * s);
    this.eyes[1].set(J.eyeR, hb.X, hb.Y, hb.Z, 0.95 * s, 0.55 * s, 0.75 * s);
    const big = o.fang;
    for (const [i, sd] of [[0, -1], [1, 1]]) {
      const b = addP(lerpP(J.hinge, J.nose, 0.78), hs, sd * 1 * s);
      this.fangs[i].set(b, addP(b, up, -(big ? 4.5 : 2.1) * s), (big ? 0.75 : 0.5) * s);
      const lb = addP(lerpP(J.hinge, J.jawTip, 0.8), hs, sd * 0.8 * s);
      this.fangs[i + 2].set(lb, addP(lb, up, 1.3 * s), 0.4 * s);
    }

    // legs: one tube each from inside the body down to the paw, thick at the top
    for (let i = 0; i < 4; i++) {
      const lg = J['lg' + i], L = this.legs[i], front = i < 2;
      const top = addP(lg[0], up, (front ? 2.5 : 2) * s);
      L.leg.set([top, lerpP(lg[0], lg[1], 0.55), lg[1], lg[2], lg[3]],
        front ? [3.5 * s, 2.9 * s, 2 * s, 1.4 * s, 1.3 * s] : [4.6 * s, 3.6 * s, 2.3 * s, 1.45 * s, 1.3 * s],
        front ? [3.8 * s, 3.2 * s, 2.2 * s, 1.5 * s, 1.35 * s] : [5.4 * s, 4.4 * s, 2.6 * s, 1.5 * s, 1.35 * s], side);
      const pb = basisFrom(F.clone().setY(0).normalize(), _Y.clone());
      L.paw.set(addP(lg[3], { x: fw.x, y: fw.y, u: 0 }, 0.9 * s), pb.X, pb.Y, pb.Z, 1.9 * s, 1.2 * s, 2.4 * s);
      lock(L.tuft, lg[1], { x: -fw.x * 3.2, y: -fw.y * 3.2, u: -fw.u * 3.2 - 1.4 }, s, 1.1 * s);
    }

    // tail: bushy, thickest in the middle, ending in a pale-tipped brush
    const t = J.tail;
    this.tail.set(t, [1.3 * s, 2.2 * s, 2.7 * s, 2.4 * s, 1.2 * s], [1.4 * s, 2.4 * s, 2.9 * s, 2.5 * s, 1.2 * s], side);
    lock(this.tailTip, t[3], { x: t[4].x - t[3].x, y: t[4].y - t[3].y, u: t[4].u - t[3].u }, 1.7, 2.6 * s);

    // spine plates raked back, tallest over the shoulders; plain wolves get ragged fur instead
    this.spikes.forEach((sp, i) => {
      const kk = 0.05 + i * 0.14, b = addP(lerpP(hip, sho, kk), up, 5.2 * s * Math.min(1.2, k));
      sp.set(b, addP(addP(b, up, (3.5 + kk * 4) * s), fw, -4 * s), 1.9 * s);
    });
    this.backFur.forEach((f, i) => {
      const kk = 0.1 + i * 0.16;
      lock(f, addP(lerpP(hip, sho, kk), up, 5.3 * s), { x: -fw.x * 4.2, y: -fw.y * 4.2, u: -fw.u * 4.2 + 1.6 + kk }, s, 1.8 * s, 0.15);
    });
    this.belly.forEach((f, i) => {
      lock(f, addP(lerpP(hip, sho, 0.35 + i * 0.17), up, -7.2 * s), { x: -fw.x * 3, y: -fw.y * 3, u: -fw.u * 3 - 2.2 }, s, 1.6 * s);
    });
    // a ruff of fur at the throat (the Howler's and the boss's is a full mane)
    const n = this.ruff.length, base = lerpP(J.neckBase, J.head, 0.3), mane = this.o.mane;
    this.ruff.forEach((r, i) => {
      const a = (i / (n - 1) - 0.5) * (mane ? 4.6 : 3);
      const b = addP(addP(base, side, Math.sin(a) * 4.4 * s * k), up, Math.cos(a) * 3.2 * s);
      const d = addP(addP({ x: -fw.x * 6.5, y: -fw.y * 6.5, u: -fw.u * 6.5 }, side, Math.sin(a) * 2.8), up, mane ? 2 : -1);
      lock(r, b, d, s, (mane ? 2.4 : 1.9) * s, mane ? 0.12 : 0);
    });
    // glowing cracks along the flanks
    this.embers.forEach((e, i) => {
      const sd = i % 2 ? 1 : -1, kk = 0.3 + (i >> 1) * 0.2;
      const c = addP(addP(lerpP(hip, sho, kk), side, sd * 6.4 * s * k), up, (-1 + (i >> 1)) * s);
      const R = basisFrom(bb.Z.clone().applyAxisAngle(bb.X, 0.5 * sd), bb.X.clone().multiplyScalar(sd));
      e.set(c, R.X, R.Y, R.Z, 0.5 * s, 0.4 * s, 3.4 * s);
    });
    this.b.look(o.tint || null, o.alpha === undefined ? 1 : o.alpha);
    this.b.bake();
  }
}

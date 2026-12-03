'use strict';
// The 3D renderer. three.js draws the bodies and the rooms; the 2D canvas keeps everything else
// (telegraphs, effects, numbers, UI) and composites the 3D image into itself.
//
// The camera copies the 2D canvas's current transform exactly: a point (x, y, u) lands on the same
// pixel as the 2D projection x, y·TILT − u. So telegraphs, sparks and damage numbers drawn in 2D
// line up with the 3D bodies to the pixel, at any zoom or shake.
//
// Bodies are queued by renderBiped / renderQuad (rig/paint.js, rig/quad.js) and drawn together by
// R3.flush(ctx), so the depth buffer sorts them against each other. Meshes are pooled and fully
// posed from the rig every frame.
//
// If WebGL or three.js is missing, R3.on stays false and the old 2D painter draws everything.

const R3_PIXEL = 2.5;   // logical pixels per art pixel in the pixel-art look

const R3 = {
  on: false,
  q: [],                 // bodies queued since the last flush
  pool: {},              // free meshes by key
  used: [],
  roomKey: null,

  // A renderer: smooth (antialiased, soft shadows) or pixel (hard edges, hard shadows).
  makeRenderer(pixel) {
    let r;
    try { r = new THREE.WebGLRenderer({ antialias: !pixel, alpha: true, premultipliedAlpha: true }); } catch (e) { return null; }
    if (!r.getContext()) return null;
    r.setPixelRatio(1);
    r.setClearColor(0x000000, 0);
    r.shadowMap.enabled = true;
    r.shadowMap.type = pixel ? THREE.BasicShadowMap : THREE.PCFShadowMap;
    r.outputColorSpace = THREE.SRGBColorSpace;
    return r;
  },

  // Pixel art: the 3D scene drawn at a low resolution (one art pixel = R3_PIXEL logical pixels),
  // blown up with hard edges, with a one-pixel ink outline around every body. The default look;
  // Options can switch to smooth 3D.
  get pixel() { return !(G.settings && G.settings.art === 'smooth'); },

  init() {
    if (typeof THREE === 'undefined' || /[?&]flat\b/.test(location.search)) return;
    const r = this.makeRenderer(this.pixel);
    if (!r) return;
    this.r = r; this.rMode = this.pixel;
    this.scene = new THREE.Scene();
    this.cam = new THREE.OrthographicCamera();
    this.cam.updateProjectionMatrix = () => {};
    this.bodies = new THREE.Group(); this.scene.add(this.bodies);
    this.roomG = new THREE.Group(); this.scene.add(this.roomG);
    this.lightsG = new THREE.Group(); this.scene.add(this.lightsG);

    // light: a cool moon from the upper left in front, sky fill, and a coloured back light
    const hemi = this.hemi = new THREE.HemisphereLight(0x8a96c8, 0x2a2026, 1.8);
    const key = this.key = new THREE.DirectionalLight(0xdfe6ff, 3.2);
    key.castShadow = true;
    key.shadow.mapSize.set(1536, 1536);
    key.shadow.bias = -0.0008; key.shadow.normalBias = 0.6;
    key.shadow.radius = 2.5;
    const back = this.back = new THREE.DirectionalLight(0x6a8cff, 1.6);
    this.scene.add(hemi, key, key.target, back, back.target);

    // a floor that shows only the shadows the bodies cast
    this.catcher = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShadowMaterial({ opacity: 0.55, depthWrite: false }));
    this.catcher.rotation.x = -Math.PI / 2;
    this.catcher.receiveShadow = true;
    this.catcher.frustumCulled = false;
    this.scene.add(this.catcher);
    this.on = true;
  },

  // ---------------------------------------------------------- queueing bodies

  take(key, make) {
    const list = this.pool[key] || (this.pool[key] = []);
    const m = list.pop() || make();
    m.key = key;
    if (!m.group.parent) this.bodies.add(m.group);
    m.group.visible = true;
    this.used.push(m);
    return m;
  },

  biped(ctx, J, style, o) {
    const h = this.take('hunter' + style, () => new Hunter3(style));
    h.b.ink.visible = !this.pixel;
    h.update(J, o);
    const pal = STYLES[style] || STYLES.A;
    // eye glow is a 2D halo, so it shows only while the face is turned toward the camera
    const face = clamp((Math.sin(J.aH) + 0.2) * 2.5, 0, 1);
    const glows = pal.eyeGlow ? [J.eyeL, J.eyeR].map(p => ({ p, r: 3, c: pal.eye, a: 0.4 * face * (o.alpha ?? 1) })) : [];
    this.q.push({ m: h, J, glows, ghost: o.ghost ? { color: o.ghostColor || pal.ghost, tag: o.ghostTag, life: o.ghostLife || 0.25 } : null });
  },

  quad(ctx, J, style, kind, o) {
    const key = `quad${style}|${kind}|${o.size}|${o.bulk || 1}|${!!o.spikes}|${!!o.mane}`;
    const m = this.take(key, () => new Quad3(style, kind, { size: o.size, bulk: o.bulk, spikes: o.spikes, mane: o.mane }));
    m.b.ink.visible = !this.pixel;
    m.update(J, o);
    const st = QSTYLES[style] || QSTYLES.A, pal = st[kind] || st.foe;
    const hx = J.nose.x - J.head.x, hy = J.nose.y - J.head.y, face = clamp((hy / (Math.hypot(hx, hy) || 1) + 0.35) * 2, 0, 1);
    const a = (o.alpha ?? 1) * pal.eyeGlow * (o.eyeBright || 1) * face;
    const glows = a > 0 ? [J.eyeL, J.eyeR].map(p => ({ p, r: 2.8 * o.size, c: pal.eye, a: a * 0.8 })) : [];
    this.q.push({ m, J, glows });
  },

  // ---------------------------------------------------------- drawing

  // the 2D canvas transform as a projection: (x, y, u) to the pixel the 2D view would put it on
  aim(ctx) {
    const c = ctx.canvas, px = this.pixel;
    if (px !== this.rMode) {
      // switching look: a renderer of the other kind (kept, so switching back is free)
      this.rs = this.rs || {};
      this.rs[this.rMode] = this.r;
      this.r = this.rs[px] || this.makeRenderer(px);
      this.rMode = px; this.W = this.H = 0;
    }
    // art pixel size in device pixels; the low-res image covers the canvas when blown up by k
    const k = px ? Math.max(2, Math.round(R3_PIXEL * view.s)) : 1;
    const gw = Math.ceil(c.width / k), gh = Math.ceil(c.height / k), W = gw * k, H = gh * k;
    if (this.W !== W || this.H !== H || this.k !== k) { this.r.setSize(gw, gh, false); this.W = W; this.H = H; this.k = k; this.gw = gw; this.gh = gh; }
    const M0 = ctx.getTransform(), T = TILT, mid = 1000, half = 4000;
    // snap the view to whole art pixels, so the pixels do not crawl as the camera glides
    const M = px ? { a: M0.a, b: M0.b, c: M0.c, d: M0.d, e: Math.round(M0.e / k) * k, f: Math.round(M0.f / k) * k } : M0;
    const P = this.cam.projectionMatrix;
    P.set(
      2 * M.a / W, -2 * M.c / W, 2 * M.c * T / W, 2 * M.e / W - 1,
      -2 * M.b / H, 2 * M.d / H, -2 * M.d * T / H, 1 - 2 * M.f / H,
      0, -T / half, -1 / half, mid / half,
      0, 0, 0, 1,
    );
    this.cam.projectionMatrixInverse.copy(P).invert();
    this.M = M;
  },

  // fit the shadow map around the bodies being drawn
  fitShadow(items) {
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const it of items) { const r = it.J.root; x0 = Math.min(x0, r.x); x1 = Math.max(x1, r.x); y0 = Math.min(y0, r.y); y1 = Math.max(y1, r.y); }
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, ext = Math.max(x1 - x0, y1 - y0) / 2 + 170;
    const k = this.key, sc = k.shadow.camera;
    k.target.position.set(cx, 0, cy);
    k.position.set(cx - 0.45 * 1200, 1200, cy + 0.55 * 1200);
    sc.left = sc.bottom = -ext; sc.right = sc.top = ext; sc.near = 10; sc.far = 3200;
    sc.updateProjectionMatrix();
    this.back.target.position.set(cx, 0, cy);
    this.back.position.set(cx + 300, 700, cy - 1200);
    this.catcher.position.set(cx, 0.15, cy);
    this.catcher.scale.set(ext * 2 + 400, ext * 2 + 400, 1);
  },

  // Draw every body queued since the last flush into ctx, under whatever transform ctx has now.
  flush(ctx) {
    const items = this.q;
    if (!this.on || !items.length) return;
    this.q = [];
    this.aim(ctx);
    this.fitShadow(items);
    this.roomG.visible = false; this.catcher.visible = true;
    this.r.render(this.scene, this.cam);
    this.blit(ctx, true);
    // eye glow stays a 2D halo, like the old painter's accents
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const it of items) for (const g of it.glows) if (g.a > 0.01) glow(ctx, g.p.x, g.p.y * TILT - g.p.u, g.r, g.c, Math.min(1, g.a));
    ctx.restore();
    for (const it of items) if (it.ghost) this.ghost(ctx, it);
    for (const m of this.used) { m.group.visible = false; this.pool[m.key].push(m); }
    this.used = [];
  },

  // Copy the 3D image into ctx. In pixel mode it is blown up with hard edges, and bodies
  // (outline) first get a one-pixel ink line around their silhouette.
  blit(ctx, outline = false) {
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    if (!this.pixel) ctx.drawImage(this.r.domElement, 0, 0);
    else {
      const src = outline ? this.outline(this.r.domElement) : this.r.domElement;
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(src, 0, 0, this.gw, this.gh, 0, 0, this.W, this.H);
    }
    ctx.restore();
  },

  // the silhouette in ink, one art pixel out on every side, under the image
  outline(src) {
    const mk = () => { const c = document.createElement('canvas'); return { c, g: c.getContext('2d') }; };
    const O = this.po || (this.po = mk()), S = this.ps || (this.ps = mk()), w = this.gw, h = this.gh;
    for (const L of [O, S]) if (L.c.width !== w || L.c.height !== h) { L.c.width = w; L.c.height = h; }
    S.g.globalCompositeOperation = 'source-over'; S.g.clearRect(0, 0, w, h);
    S.g.drawImage(src, 0, 0);
    S.g.globalCompositeOperation = 'source-in'; S.g.fillStyle = '#06050c'; S.g.fillRect(0, 0, w, h);
    O.g.clearRect(0, 0, w, h);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) O.g.drawImage(S.c, dx, dy);
    O.g.drawImage(src, 0, 0);
    return O.c;
  },

  // an afterimage: this body alone in one flat colour, kept as an image for FX.drawGhosts
  ghost(ctx, it) {
    for (const m of this.used) m.group.visible = m === it.m;
    this.catcher.visible = false;
    const b = it.m.b;
    b.look({ color: it.ghost.color, a: 1 }, 1, true);
    this.key.castShadow = false;
    this.r.render(this.scene, this.cam);
    const M = this.M, r = it.J.root;
    const dx = r.x - BOX.ox, dy = r.y * TILT - (r.u || 0) - BOX.oy;
    const sx = M.a * dx + M.e, sy = M.d * dy + M.f, pw = Math.ceil(BOX.w * M.a), ph = Math.ceil(BOX.h * M.d), kk = this.pixel ? this.k : 1;
    const pool = CharLayer.ghosts;
    if (pool.length < 16) pool.push(mkLayer());
    const L = pool[CharLayer.gi++ % pool.length];
    if (L.c.width < pw || L.c.height < ph) { L.c.width = pw; L.c.height = ph; }
    L.g.setTransform(1, 0, 0, 1, 0, 0);
    L.g.clearRect(0, 0, L.c.width, L.c.height);
    L.g.imageSmoothingEnabled = false;
    L.g.drawImage(this.r.domElement, sx / kk, sy / kk, pw / kk, ph / kk, 0, 0, pw, ph);
    FX.ghosts = FX.ghosts.filter(x => x.img !== L.c);
    FX.ghosts.push({ img: L.c, pw, ph, dx, dy, w: BOX.w, h: BOX.h, life: it.ghost.life, max: it.ghost.life, tag: it.ghost.tag });
    b.look(null, 1);
    this.key.castShadow = true;
  },

  // ---------------------------------------------------------- rooms

  // Draw the room (floor, walls, props) into ctx. Called in place of drawArena.
  drawRoom(ctx, room) {
    if (!room.r3) room.r3 = room.pit ? buildPit3(room) : buildKennel3(room);
    const R = room.r3;
    if (this.roomKey !== R) {
      this.roomG.clear(); this.lightsG.clear();
      this.roomG.add(R.meshes); this.lightsG.add(R.lights);
      this.roomKey = R;
      this.back.color.set(R.backCol);
      this.key.color.set(R.keyCol); this.hemi.color.set(R.skyCol);
    }
    R.update(room);
    // only the four torches nearest the view light the scene: a fixed count keeps one shader
    const cx = Cam.x, cy = (Cam.y + 60) / TILT;
    const near = R.torches.slice().sort((a, b) => Math.hypot(a.x - cx, a.y - cy) - Math.hypot(b.x - cx, b.y - cy));
    near.forEach((T, i) => { T.L.visible = i < 4; });
    this.aim(ctx);
    this.roomG.visible = true; this.catcher.visible = false; this.bodies.visible = false;
    this.key.castShadow = false;
    this.r.render(this.scene, this.cam);
    this.key.castShadow = true; this.bodies.visible = true;
    this.blit(ctx);
  },

  // the title screen has no room: no torches, a blue back light
  noRoom() {
    if (!this.on || this.roomKey === 'none') return;
    this.roomG.clear(); this.lightsG.clear(); this.roomKey = 'none';
    this.back.color.set(0x5a7cff); this.key.color.set(0xdfe6ff); this.hemi.color.set(0x8a96c8);
  },
};

// ---------------------------------------------------------------- room pieces

const ROOMMAT = {};
function roomMat(key, make) { return ROOMMAT[key] || (ROOMMAT[key] = make()); }
const stoneMat = (c) => roomMat('st' + c, () => new THREE.MeshLambertMaterial({ color: c }));

// a floor texture drawn in ground units (one canvas pixel per unit, up to 2048)
function floorTexture(W, H, paint) {
  const k = Math.min(1, 2048 / Math.max(W, H));
  const c = document.createElement('canvas');
  c.width = Math.round(W * k); c.height = Math.round(H * k);
  const g = c.getContext('2d');
  g.scale(k, k);
  paint(g);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// Dressed stone blocks with mortar lines and wear, tiled `rx` by `ry` times across a face.
let STONE_CANVAS = null;
function stoneCanvas() {
  if (STONE_CANVAS) return STONE_CANVAS;
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#8a8590'; g.fillRect(0, 0, 256, 256);
  const rows = 4, rh = 64;
  for (let r = 0; r < rows; r++) {
    const off = r % 2 ? 0 : -42;
    for (let x = off; x < 256; x += 85) {
      const v = 0.82 + Math.random() * 0.22;
      g.fillStyle = `rgb(${138 * v | 0},${133 * v | 0},${144 * v | 0})`;
      g.fillRect(x + 3, r * rh + 3, 79, rh - 6);
      g.fillStyle = 'rgba(255,255,255,0.08)'; g.fillRect(x + 3, r * rh + 3, 79, 4);   // a lit top lip
      g.fillStyle = 'rgba(0,0,0,0.16)'; g.fillRect(x + 3, r * rh + rh - 9, 79, 6);    // a shaded underside
      for (let i = 0; i < 5; i++) { g.fillStyle = 'rgba(0,0,0,0.1)'; g.beginPath(); g.ellipse(x + rand(10, 75), r * rh + rand(10, 54), rand(4, 12), rand(3, 8), rand(3), 0, TAU); g.fill(); }
    }
  }
  g.fillStyle = 'rgba(0,0,0,0.0)';
  return (STONE_CANVAS = c);
}
function stoneWall(color, rx, ry) {
  return roomMat(`sw${color}_${rx}_${ry}`, () => {
    const t = new THREE.CanvasTexture(stoneCanvas());
    t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 4;
    return new THREE.MeshLambertMaterial({ color, map: t });
  });
}

// ---- props: chains, bones, skulls, rubble (scenery only; nothing collides with them)
const ironMat = () => roomMat('iron', () => new THREE.MeshLambertMaterial({ color: 0x5a524c }));
const boneMat = () => roomMat('bone', () => new THREE.MeshLambertMaterial({ color: 0x8a7f6c }));

// a chain hanging from (x, u, y): oval links, each turned a quarter from the last
function addChain(group, x, u, y, n, sway = 0) {
  const g = geoCache('link', () => new THREE.TorusGeometry(3, 0.9, 4, 8));
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(g, ironMat());
    m.position.set(x + Math.sin(i * 0.7) * sway, u - i * 7.5, y);
    m.scale.set(0.8, 1.3, 1);
    m.rotation.y = i % 2 ? Math.PI / 2 : 0;
    group.add(m);
  }
}
const GEO3 = {};
function geoCache(k, make) { return GEO3[k] || (GEO3[k] = make()); }

// a scatter of bones: long bones, ribs, sometimes a skull
function addBones(group, x, y, n, skull = true) {
  for (let i = 0; i < n; i++) {
    const L = rand(10, 22), m = new THREE.Mesh(geoCache('bone' + (L | 0), () => new THREE.CylinderGeometry(1.2, 1.2, L, 5)), boneMat());
    m.position.set(x + rand(-22, 22), 1.4, y + rand(-16, 16));
    m.rotation.set(Math.PI / 2, 0, rand(TAU)); m.rotateX(rand(-0.2, 0.2));
    group.add(m);
    for (const e of [-1, 1]) {
      const k = new THREE.Mesh(geoCache('knob', () => new THREE.IcosahedronGeometry(2, 0)), boneMat());
      k.position.copy(m.position).add(new THREE.Vector3(0, e * L / 2, 0).applyEuler(m.rotation));
      group.add(k);
    }
  }
  if (skull) {
    const s = new THREE.Group();
    const cr = new THREE.Mesh(geoCache('cran', () => new THREE.IcosahedronGeometry(6, 1)), boneMat());
    cr.scale.set(1, 0.85, 1.15);
    const sn = new THREE.Mesh(geoCache('snout', () => new THREE.CylinderGeometry(2.2, 3.6, 10, 5)), boneMat());
    sn.rotation.x = Math.PI / 2; sn.position.set(0, -1.5, 8);
    const eyeG = geoCache('sock', () => new THREE.IcosahedronGeometry(1.6, 0)), dark = stoneMat(0x0a0808);
    for (const sx of [-2.6, 2.6]) { const e = new THREE.Mesh(eyeG, dark); e.position.set(sx, 0.6, 5.2); s.add(e); }
    s.add(cr, sn);
    s.position.set(x + rand(-10, 10), 4.5, y + rand(-6, 6)); s.rotation.y = rand(TAU);
    group.add(s);
  }
}

function addRubble(group, x, y, n, spread = 30) {
  for (let i = 0; i < n; i++) {
    const r = rand(4, 11), m = new THREE.Mesh(geoCache('rub' + (r | 0), () => new THREE.DodecahedronGeometry(r, 0)), stoneMat(0x3a3438));
    m.position.set(x + rand(-spread, spread), r * 0.5, y + rand(-spread * 0.6, spread * 0.6));
    m.rotation.set(rand(TAU), rand(TAU), rand(TAU));
    group.add(m);
  }
}

function addBox(group, mat, x, u, y, sx, su, sy, rotY = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(sx, su, sy), mat);
  m.position.set(x, u, y); m.rotation.y = rotY;
  m.castShadow = true; m.receiveShadow = true;
  group.add(m);
  return m;
}

// A torch: an iron bracket, a flame that flickers, a warm (or cold) light on the floor and walls.
function makeTorch(meshes, lights, x, u, y, col, power) {
  addBox(meshes, stoneMat(0x17141b), x, u - 14, y, 7, 24, 7);
  addBox(meshes, stoneMat(0x2a2530), x, u - 1, y, 13, 4, 13);
  const flame = new THREE.Mesh(new THREE.ConeGeometry(5, 18, 5), new THREE.MeshBasicMaterial({ color: col }));
  const core = new THREE.Mesh(new THREE.ConeGeometry(2.6, 10, 5), new THREE.MeshBasicMaterial({ color: 0xfff0d0 }));
  flame.position.set(x, u + 9, y); core.position.set(x, u + 6, y);
  meshes.add(flame, core);
  const L = new THREE.PointLight(col, power, 700, 1);
  L.position.set(x, u + 14, y + 26);
  lights.add(L);
  return { flame, core, L, x, y, power, lit: 1 };
}

function flicker(T, t, lit) {
  const f = (0.75 + Math.sin(t * 9 + T.x) * 0.12 + Math.sin(t * 23 + T.x * 2) * 0.08) * lit;
  T.L.intensity = T.power * f;
  T.flame.visible = T.core.visible = lit > 0.03;
  T.flame.scale.set(0.6 + f * 0.5, 0.5 + f * 0.7, 0.6 + f * 0.5);
  T.core.scale.copy(T.flame.scale);
}

// Kennel rooms: flagstone floor, a back wall with pillars, cold blue torches.
function buildKennel3(room) {
  const W = room.W, H = room.H, meshes = new THREE.Group(), lights = new THREE.Group();
  const tex = floorTexture(W, H, g => {
    // worn flagstones of uneven sizes, with grime and scuffs
    // big square-ish slabs: each row its own height, slabs of varied widths, edges slightly worn
    g.fillStyle = '#211e28'; g.fillRect(0, 0, W, H);
    for (let y = 0; y < H;) {
      const th = rand(80, 120);
      for (let x = -rand(80); x < W;) {
        const tw = rand(80, 140), v = Math.random();
        const c = v < 0.3 ? '#34303d' : v < 0.7 ? '#2e2a36' : '#29262f';
        g.fillStyle = c;
        g.beginPath();
        const j = () => rand(-2.5, 2.5);
        g.moveTo(x + 3 + j(), y + 3 + j()); g.lineTo(x + tw - 3 + j(), y + 3 + j());
        g.lineTo(x + tw - 3 + j(), y + th - 3 + j()); g.lineTo(x + 3 + j(), y + th - 3 + j());
        g.closePath(); g.fill();
        g.fillStyle = 'rgba(255,255,255,0.03)'; g.fillRect(x + 4, y + 4, tw - 8, 5);
        x += tw;
      }
      y += th;
    }
    for (let i = 0; i < 120; i++) {
      g.fillStyle = Math.random() < 0.5 ? 'rgba(0,0,0,0.12)' : 'rgba(255,255,255,0.025)';
      g.beginPath(); g.ellipse(rand(W), rand(H), rand(20, 70), rand(14, 40), rand(TAU), 0, TAU); g.fill();
    }
    g.strokeStyle = 'rgba(0,0,0,0.55)'; g.lineWidth = 2;
    for (let i = 0; i < 30; i++) {
      let x = rand(W), y = rand(H);
      g.beginPath(); g.moveTo(x, y);
      for (let j = 0; j < 5; j++) { x += rand(-40, 40); y += rand(-30, 30); g.lineTo(x, y); }
      g.stroke();
    }
    g.save(); g.translate(W / 2, H / 2);
    g.strokeStyle = 'rgba(110,160,255,0.35)';
    for (const [r, lw] of [[250, 4], [232, 1.5], [150, 3]]) { g.lineWidth = lw; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); }
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * TAU;
      g.beginPath(); g.moveTo(Math.cos(a) * 150, Math.sin(a) * 150); g.lineTo(Math.cos(a) * 232, Math.sin(a) * 232); g.stroke();
    }
    g.restore();
    // grime gathers along the walls and the room fades into the dark at its edges
    for (const [x0, y0, x1, y1, w] of [[0, 0, 0, 90, W], [0, H, 0, H - 110, W]]) {
      const eg = g.createLinearGradient(x0, y0, x1, y1);
      eg.addColorStop(0, 'rgba(0,0,0,0.6)'); eg.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = eg; g.fillRect(0, Math.min(y0, y1), w, Math.abs(y1 - y0));
    }
    for (const [x0, x1] of [[0, 90], [W, W - 90]]) {
      const eg = g.createLinearGradient(x0, 0, x1, 0);
      eg.addColorStop(0, 'rgba(0,0,0,0.6)'); eg.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = eg; g.fillRect(Math.min(x0, x1), 0, 90, H);
    }
  });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshLambertMaterial({ map: tex }));
  floor.rotation.x = -Math.PI / 2; floor.position.set(W / 2, 0, H / 2); floor.receiveShadow = true;
  meshes.add(floor);

  // back wall of dressed stone, its pillars and a skirting ledge; low side walls into the dark
  const wall = stoneWall(0x5c5872, Math.round((W + 240) / 120), 3), pillar = stoneWall(0x34303e, 1, 3), dark = stoneMat(0x121018);
  addBox(meshes, wall, W / 2, 85, -20, W + 240, 170, 40);
  addBox(meshes, dark, W / 2, 6, 4, W + 240, 12, 10);
  addBox(meshes, stoneMat(0x2a2632), W / 2, 174, -14, W + 240, 8, 52);
  for (const x of [-15, W + 15]) addBox(meshes, stoneWall(0x2c2834, Math.round(H / 120), 1), x, 40, H / 2, 30, 80, H + 40);
  const torches = [];
  for (let x = 100; x < W; x += 200) {
    addBox(meshes, pillar, x, 85, -6, 40, 170, 30);
    addBox(meshes, dark, x, 7, 10, 54, 14, 20);
    addBox(meshes, stoneMat(0x2a2632), x, 166, -4, 50, 10, 38);
    torches.push(makeTorch(meshes, lights, x, 86, 20, 0x4a7dff, 260));
    // chains between the pillars, bones and rubble at the foot of the wall
    if (x + 100 < W) {
      addChain(meshes, x + 70, 150, 5, 9, 1.5);
      addChain(meshes, x + 130, 150, 5, 6, 1);
      if (Math.random() < 0.6) addBones(meshes, x + 100 + rand(-30, 30), 22, 3, Math.random() < 0.5);
      else addRubble(meshes, x + 100, 16, 4, 24);
    }
  }
  // a few heaps along the side walls
  for (let i = 0; i < 3; i++) {
    addBones(meshes, 30 + rand(10), rand(150, H - 100), 2, i === 1);
    addRubble(meshes, W - 30 - rand(10), rand(150, H - 100), 3, 18);
  }
  return {
    meshes, lights, torches, backCol: 0x5a7cff, keyCol: 0xd4dcff, skyCol: 0x7a86b8,
    update() { for (const T of torches) flicker(T, G.time, 1); },
  };
}

// The boss pit: a round floor of packed earth and old flagstones, a faceted stone wall around the
// far half with the cage doors set into it, a low lip along the near half, torches between cages.
function buildPit3(room) {
  const meshes = new THREE.Group(), lights = new THREE.Group();
  const { cx, cy, R } = PIT, wh = PIT.wallH;
  const tex = floorTexture(R * 2, R * 2, g => {
    const c = R;
    const fl = g.createRadialGradient(c, c, 40, c, c, R);
    fl.addColorStop(0, '#4a4044'); fl.addColorStop(1, '#2a2328');
    g.fillStyle = fl; g.fillRect(0, 0, R * 2, R * 2);
    for (let i = 0; i < 220; i++) {
      const a = rand(TAU), r = Math.sqrt(Math.random()) * R;
      g.fillStyle = Math.random() < 0.5 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.16)';
      g.beginPath(); g.ellipse(c + Math.cos(a) * r, c + Math.sin(a) * r, rand(20, 50), rand(14, 30), rand(TAU), 0, TAU); g.fill();
    }
    g.strokeStyle = 'rgba(0,0,0,0.5)'; g.lineWidth = 2;
    for (let i = 0; i < 36; i++) {
      let x = c + rand(-R, R) * 0.9, y = c + rand(-R, R) * 0.9;
      g.beginPath(); g.moveTo(x, y);
      for (let j = 0; j < 5; j++) { x += rand(-40, 40); y += rand(-40, 40); g.lineTo(x, y); }
      g.stroke();
    }
    g.fillStyle = 'rgba(90,12,12,0.3)';
    for (let i = 0; i < 14; i++) { const a = rand(TAU), r = rand(R * 0.5, R * 0.95); g.beginPath(); g.ellipse(c + Math.cos(a) * r, c + Math.sin(a) * r, rand(18, 50), rand(10, 26), rand(TAU), 0, TAU); g.fill(); }
    g.strokeStyle = 'rgba(255,110,50,0.22)';
    for (const [r, lw] of [[250, 4], [232, 1.5], [150, 3]]) { g.lineWidth = lw; g.beginPath(); g.arc(c, c, r, 0, TAU); g.stroke(); }
    const eg = g.createRadialGradient(c, c, R * 0.72, c, c, R);
    eg.addColorStop(0, 'rgba(0,0,0,0)'); eg.addColorStop(1, 'rgba(0,0,0,0.55)');
    g.fillStyle = eg; g.fillRect(0, 0, R * 2, R * 2);
  });
  const floor = new THREE.Mesh(new THREE.CircleGeometry(R + 30, 64), new THREE.MeshLambertMaterial({ map: tex }));
  floor.rotation.x = -Math.PI / 2; floor.position.set(cx, 0, cy); floor.receiveShadow = true;
  // the circle's UVs run across its square, so the texture lines up with the ground
  meshes.add(floor);

  const wall = stoneWall(0x6a5a60, 1, 2), lip = stoneWall(0x3a3036, 1, 0.3), cap = stoneMat(0x4a3f44);
  const N = 40;
  for (let i = 0; i < N; i++) {
    const a = Math.PI + (i + 0.5) / N * Math.PI, seg = Math.PI * (R + 20) / N * 1.06;
    const x = cx + Math.cos(a) * (R + 20), y = cy + Math.sin(a) * (R + 20);
    const h = wh + (i % 3) * 6;
    addBox(meshes, wall, x, h / 2, y, seg, h, 40, -a + Math.PI / 2);
    addBox(meshes, cap, cx + Math.cos(a) * (R + 14), h + 4, cy + Math.sin(a) * (R + 14), seg * 0.98, 8, 52, -a + Math.PI / 2);
    // iron spikes along the top of the wall, to keep beasts in
    if (i % 2 === 0) for (const d of [-0.3, 0.3]) {
      const sp = new THREE.Mesh(geoCache('wspike', () => new THREE.ConeGeometry(2.4, 22, 4)), ironMat());
      const aa = a + d * (Math.PI / N);
      sp.position.set(cx + Math.cos(aa) * (R + 8), h + 18, cy + Math.sin(aa) * (R + 8));
      sp.rotation.set(0, 0, 0); sp.rotateOnWorldAxis(new THREE.Vector3(-Math.sin(aa), 0, Math.cos(aa)), -0.35);
      meshes.add(sp);
    }
    // the near half: a low dark lip
    const b = (i + 0.5) / N * Math.PI;
    addBox(meshes, lip, cx + Math.cos(b) * (R + 18), 9, cy + Math.sin(b) * (R + 18), seg, 18, 36, -b + Math.PI / 2);
  }
  // chains hanging between the cages, old kills along the foot of the wall
  for (let i = 0; i < room.cages.length - 1; i++) {
    const a = (room.cages[i].ang * 0.5 + room.cages[i + 1].ang * 0.5);
    for (const d of [-0.1, 0.1]) { const p = pitPoint(a + d, 5); addChain(meshes, p.x, 140, p.y, 7 + (i % 3) * 2, 1.2); }
  }
  for (let i = 0; i < 9; i++) {
    const a = Math.PI + 0.15 + i / 8 * (Math.PI - 0.3), p = pitPoint(a + rand(-0.08, 0.08), rand(40, 80));
    if (i % 3 === 1) addRubble(meshes, p.x, p.y, 4, 22); else addBones(meshes, p.x, p.y, 3 + (i % 2), i % 2 === 0);
  }
  for (let i = 0; i < 4; i++) { const p = pitPoint(rand(0.4, Math.PI - 0.4), rand(60, 110)); addBones(meshes, p.x, p.y, 2, false); }
  const torches = room.torches.map(t => {
    const p = pitPoint(t.ang, 2);
    const T = makeTorch(meshes, lights, p.x, 92, p.y, 0xff7a30, 330);
    T.src = t;
    return T;
  });
  const cages = room.cages.map(c => buildCage3(meshes, c));
  return {
    meshes, lights, torches, backCol: 0xff7a40, keyCol: 0xf0dcc8, skyCol: 0x8a7470,
    update(room) {
      for (const T of torches) flicker(T, G.time, T.src.lit);
      for (const C of cages) C.update();
    },
  };
}

// A cage door in the wall: a dark arch, iron bars (shut, rattling, raised, bent) or a heap of rubble,
// and eyes in the dark behind it.
function buildCage3(meshes, cage) {
  const g = new THREE.Group();
  const p = pitPoint(cage.ang, -2);
  g.position.set(p.x, 0, p.y);
  g.rotation.y = -cage.ang - Math.PI / 2;     // local +x along the wall, local +z into the pit
  meshes.add(g);
  const hole = new THREE.Mesh(new THREE.BoxGeometry(96, 110, 4), new THREE.MeshBasicMaterial({ color: 0x030204 }));
  hole.position.set(0, 55, 0); g.add(hole);
  const arch = new THREE.Mesh(new THREE.CylinderGeometry(48, 48, 4, 12, 1, false, -Math.PI / 2, Math.PI), hole.material);
  arch.rotation.x = Math.PI / 2; arch.position.set(0, 110, 0); arch.scale.set(1, 1, 0.55); g.add(arch);
  const frame = stoneMat(0x2a2226);
  for (const sx of [-52, 52]) addBox(g, frame, sx, 70, 4, 10, 140, 12);
  const iron = roomMat('iron', () => new THREE.MeshLambertMaterial({ color: 0x5a524c }));
  const bars = [];
  for (let i = 0; i <= 6; i++) {
    const b = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 1.8, 1, 5), iron);
    b.castShadow = true; g.add(b); bars.push(b);
  }
  const rail = addBox(g, iron, 0, 50, 8, 96, 5, 4);
  const eyeM = new THREE.MeshBasicMaterial({ color: 0xff4a32 });
  const eyes = [...Array(6)].map(() => { const e = new THREE.Mesh(new THREE.SphereGeometry(1.8, 6, 4), eyeM); g.add(e); return e; });
  const rubble = new THREE.Group(); g.add(rubble);
  for (let i = 0; i < 11; i++) {
    const r = new THREE.Mesh(new THREE.DodecahedronGeometry(rand(9, 16), 0), stoneMat(0x3a3236));
    const k = i / 10;
    r.position.set(lerp(-46, 46, k), 8 + Math.sin(k * Math.PI) * 18 + rand(-4, 4), 14 + rand(-6, 10));
    r.rotation.set(rand(TAU), rand(TAU), 0); r.castShadow = true;
    rubble.add(r);
  }
  return {
    update() {
      const st = cage.state, gone = st === 'gone';
      rubble.visible = gone;
      rail.visible = !gone;
      const lift = st === 'open' ? 70 : 0;
      bars.forEach((b, i) => {
        b.visible = !gone;
        const x = lerp(-44, 44, i / 6) + cage.shake, top = 110 + Math.sin(i / 6 * Math.PI) * 18;
        if (st === 'bent' && i > 1 && i < 6) {
          // twisted outward and down at the foot
          const fx = x + (i - 3.5) * 16, fz = 22;
          b.position.set((x + fx) / 2, (top + 4) / 2, (8 + fz) / 2);
          const d = new THREE.Vector3(fx - x, 4 - top, fz - 8), L = d.length();
          b.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
          b.scale.set(1, L, 1);
        } else {
          const bot = lift;
          b.position.set(x, (top + bot) / 2, 8); b.quaternion.identity(); b.scale.set(1, Math.max(1, top - bot), 1);
        }
      });
      rail.position.set(cage.shake, 50 + lift, 8);
      const n = st === 'rattle' ? 3 : st === 'shut' ? 1 : 0;
      eyes.forEach((e, i) => {
        const j = i >> 1, on = j < n && Math.sin(G.time * 1.3 + j * 2 + cage.ang * 5) > -0.6;
        e.visible = on;
        e.position.set((j - (n - 1) / 2) * 22 + (i & 1 ? 3 : -3), 34 + (j % 2) * 8, -6);
      });
    },
  };
}
